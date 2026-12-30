---
layout: doc
outline: deep
type: post
title: Using Secrets Safely in GitHub Actions for Fork Pull Requests
date: 2026-12-30T15:00:00+07:00
author: ansidev
gravatar: a2ac3c4477e717c7fa15041d907e71fd
twitter: "@ansidev"
permalink: /ci-cd/github-actions-secrets-for-fork-pull-requests/
categories:
  - CI/CD
  - DevOps
  - Security
tags:
  - GitHub Actions
  - Pull Requests
  - Security
---

A GitHub Actions workflow can pass its build and still fail when it reaches a step that needs a secret. This often happens when a contributor opens a pull request from a fork: for security, GitHub does not pass the base repository's secrets to the usual `pull_request` workflow. The contributor does not need to copy the token into their fork; the workflow needs a design that keeps secrets away from untrusted code and only uses them after the contribution passes the required checks.

<!-- more -->

## Why a secret is missing

A workflow may need a token to deploy a site, publish a package, upload an artifact to an external service, or run an integration check against a protected API. If that workflow runs on `pull_request` for a fork, repository secrets such as `DEPLOY_TOKEN` are unavailable. The build can succeed, then the authenticated step fails because its credential is empty or missing.

This is an intentional boundary. A pull request can change source files, build scripts, dependencies, and workflow-adjacent code. Giving that code access to a repository token would let an outside contributor use a pull request to read or send the token elsewhere.

The fix is not to ask every contributor to configure a matching token in their fork. A fork's secret does not grant access to the base repository's credential, and making contributors supply their own credentials would make the workflow inconsistent. Instead, decide which steps can run on untrusted code and keep secret access in a separate trusted step.

```mermaid
flowchart TD
    PR[Fork PR] --> Gate
    Signal[Submitted PR review<br/>no-op workflow] -->|successful workflow_run| Gate
    SameRepo[Same-repo PR<br/>pull_request_target] --> Gate
    Gate[Trusted gate<br/>checks policy]
    Gate -->|eligible: SHA| Build[Build/test<br/>without secrets]
    Gate -->|ineligible| Skip[Skip<br/>no token]
    Build --> Artifact[Untrusted artifact]
    Artifact --> Validate[Validate paths]
    Validate --> Recheck[Recheck PR state, head SHA,<br/>target branch, and fork approval]
    Recheck -->|still eligible| Deploy[Deploy static files<br/>with token]
    Recheck -->|no longer eligible| Skip

```

For a fork, a successful run of the review signal workflow triggers the trusted workflow through `workflow_run`. The artifact remains untrusted after validation. Before using the token, the deploy job checks that the PR is still open and that its head SHA and target branch match what the gate selected. For fork PRs, it also checks that the approval still applies to that SHA.

## Separate untrusted work from secret access

We applied this design to Netlify deployments in `awesome-nuxt`. The same shape works for other CI jobs that need credentials:

1. **Gate:** Trusted workflow code checks the event, target branch, commit, and any approval requirement. It chooses the exact revision that is eligible to proceed.
2. **Build or validate:** The selected pull request revision runs without deployment or service credentials. We ran the build in a Docker container with reduced privileges (`--cap-drop=ALL --security-opt=no-new-privileges`).
3. **Validate the handoff:** Before upload, the workflow checks that the output contains only regular files and directories and that paths stay inside the expected output directory. This prevents a crafted output tree from including files outside the intended artifact.
4. **Authenticated action:** A small downstream job receives the validated output and the token it needs. It does not check out or execute the pull request source.

For a deployment, the handoff is a static site artifact. For another integration, it might be a test report, package, or request assembled by trusted code. The important boundary is the same: untrusted code does not execute in a job that can read the credential.

The workflow starts with no permissions at the top level and grants each job only the permissions it needs. Actions are pinned to full commit SHAs. These controls reduce what a compromised step can access and make the workflow's trusted dependencies explicit.

The artifact does not become trusted just because it passed a path check. Our validation rejects symlinks and paths outside the configured output directory; it does not prove that every file's contents are safe. The Netlify CLI runs from a separate working directory, with `--no-build` and a dedicated empty functions directory. The artifact supplies only the static files to publish. If you adapt this pattern, check whether your deploy tool automatically runs builds, loads project configuration, or discovers server-side functions.

## Start a trusted workflow for reviewed fork contributions

GitHub has different event contexts for pull requests from the same repository and from forks. In our Netlify setup, `pull_request_target` handles the same-repository path. Fork contributions use a `pull_request_review` workflow as a no-op signal; a separate trusted workflow starts from `workflow_run` and applies the gate before building anything.

The review signal is not itself permission to deploy. The trusted gate checks the event and review state, then chooses the commit and environment. The workflow definition comes from a trusted ref, while the selected pull request revision is built separately without credentials.

In a public repository, GitHub may hold the signal workflow even when a maintainer submits the review: the fork workflow approval policy checks both the PR author and the actor who triggered the event. In **Settings → Actions → General**, look for **Approval for running fork pull request workflows from contributors**. Under **Require approval for first-time contributors**, a contributor with a previously merged commit or PR no longer needs this approval. **Require approval for all external contributors** also covers returning contributors outside the repository and its organization.

When a run is held, a maintainer with write access must inspect the pull request's workflow changes and approve the run from the pull request's **Files changed** view using **Awaiting approval → Approve workflows to run**. The fork deployment then proceeds only after both GitHub's workflow-run approval (when required by this setting) and the workflow's own current-head review gate pass. This setting controls whether a fork-triggered workflow may run; it does not grant that workflow repository secrets.

This separation matters because `pull_request_target` can access base-repository secrets. It is safe only when the privileged workflow does not run untrusted pull request code. Checking out a contributor's branch and running its scripts in that context would erase the security boundary.

## Use the workflow with pull requests

Before using this pattern in your repository, identify the inputs required by the untrusted build and by the authenticated job. Add credentials only to the base repository under **Settings → Secrets and variables → Actions**, using repository or environment secrets according to the environments your deploy job targets. Add non-secret build configuration as variables. Keep credentials out of the build job and pass only the selected artifact or result to the authenticated job. The variable and secret names depend on the service and build tooling; the Netlify names in the linked `awesome-nuxt` implementation are one project's configuration, not requirements of this pattern.

Use the workflow according to its configured event and branch rules:

- **Same-repository PR:** Open or update a PR against a supported target branch. If the implementation enables direct deployments for same-repository branches, the trusted workflow selects the current head, builds it without deployment credentials, and passes the resulting artifact to the authenticated job.
- **Fork PR:** Open or update the PR, then have an authorized maintainer submit the review required by the gate on the current head. The trusted workflow checks the reviewer's permission, review state, target branch, and exact head commit before starting the build.
- **Held workflow run:** If GitHub holds a fork-triggered run under the repository approval policy, inspect the proposed workflow changes and approve the run in GitHub. This lets the signal workflow execute; it does not replace any review required by the deployment gate.
- **Changed fork commit:** If the PR head changes, follow the gate's review policy for the new commit. Implementations that bind approval to a head SHA require a fresh approval for that SHA.

To find the result, open the workflow run for the PR and inspect the authenticated job's deployment output. The deployment target and preview URL format depend on the service and repository configuration. If the gate stops, use its log to identify whether the PR is unsupported, no longer current, or missing the required approval.

## Identify where the pull request came from

A fork pull request still targets the base repository, so checking only the base repository cannot tell you where the proposed code came from. The direct deploy guard compares `pull_request.head.repo.id` with `pull_request.base.repo.id`. The reviewed path does the opposite: it rejects same-repository heads. The linked implementation does not apply a separate Dependabot actor rule.

These are policy choices for this project, not universal rules. For your workflow, define which sources, branches, reviews, and actors are eligible before deciding where credentials become available.

## Put policy in a small, testable gate

We kept event and review decisions in Node scripts instead of embedding every rule in a long GitHub Actions expression. `netlify-gate.cjs` verifies the event source, target branch, commit, and review state. `netlify-policy.cjs` selects the commit and environment. Focused tests exercise these decisions without requiring a hosted workflow run.

For another project, the gate can be a script or a small set of workflow conditions. It should make a clear decision from trusted event data, fail closed when required data is missing, and pass only the selected revision and necessary metadata to later jobs.

## A checklist for other token-backed workflows

When a workflow needs a secret and accepts code from forks, check these boundaries:

- Does the event pass the secret to this workflow? Treat fork `pull_request` runs as having no base-repository secrets.
- Which steps execute pull request code, scripts, or dependencies? Keep those steps credential-free.
- Does a trusted gate choose the exact commit and check any review or branch requirements before privileged work starts?
- Immediately before deployment, does the privileged job recheck that the PR is open, the head SHA and target branch still match, and any required approval still applies?
- Does the secret-bearing job consume a narrow artifact or result instead of checking out and executing the pull request source?
- Is the handoff validated, including paths and file types when artifacts are involved?
- Do job permissions and action references follow least privilege and pinned revisions?
- Have fork, same-repository, unapproved, approved, closed, merged, and bot-authored cases been covered by policy tests?

The general solution is to move the secret-dependent action behind an explicit trust boundary. Let contributors build and validate their changes without privileged credentials, then give a trusted job only the input it needs to complete the authenticated operation.

## GitHub documentation

- [Managing GitHub Actions settings for a repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#controlling-changes-from-forks-to-workflows-in-public-repositories) documents the fork workflow approval policy and repository settings path.
- [Approving workflow runs from forks](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/approve-runs-from-forks) explains how a maintainer reviews and approves a held run.
- [Using secrets in GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) explains that secrets other than `GITHUB_TOKEN` are not passed to runners for workflows triggered from forked repositories, and that an unset secret expression evaluates to an empty string.
- [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) documents the trigger and activity types used by `pull_request`, `pull_request_review`, and `workflow_run`.
- [Securely using `pull_request_target`](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) explains why this event has access to base-repository secrets and why workflows must not execute untrusted pull request code in that privileged context.
- [Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) recommends least-privilege permissions and warns against checking out untrusted code in privileged `workflow_run` workflows; it also says to treat artifacts from other workflows with caution.

## Implementation reference

We implemented this pattern in [`awesome-nuxt` PR #415](https://github.com/ansidev/awesome-nuxt/pull/415). The links below point to that PR's merged commit, [`9452563`](https://github.com/ansidev/awesome-nuxt/commit/9452563c887ad6f2194010fffc3e386118879651):

- [Netlify deployment workflow](https://github.com/ansidev/awesome-nuxt/blob/9452563c887ad6f2194010fffc3e386118879651/.github/workflows/netlify_deployment.yaml) contains the trusted gate, credential-free build, artifact handoff, and privileged deploy jobs.
- [Review signal workflow](https://github.com/ansidev/awesome-nuxt/blob/9452563c887ad6f2194010fffc3e386118879651/.github/workflows/netlify_review_signal.yaml) starts on submitted pull request reviews and does not itself deploy.
- [`netlify-gate.cjs`](https://github.com/ansidev/awesome-nuxt/blob/9452563c887ad6f2194010fffc3e386118879651/.github/scripts/netlify-gate.cjs) validates event identity, PR state, review, and selected commit; [`netlify-policy.cjs`](https://github.com/ansidev/awesome-nuxt/blob/9452563c887ad6f2194010fffc3e386118879651/.github/scripts/netlify-policy.cjs) implements PR selection and approval rules.
- [Gate tests](https://github.com/ansidev/awesome-nuxt/tree/9452563c887ad6f2194010fffc3e386118879651/.github/scripts) cover the policy helpers and gate behavior.
