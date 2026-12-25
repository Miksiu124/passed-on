# How the Amplify skill was used

The `aws-amplify` skill from the AWS Agent Toolkit was installed for Claude Code on 23 December 2026, before the first line of the app was written.

```console
$ aws agent-toolkit list-installed-skills
{
    "skills": [
        {
            "agent": "Claude Code",
            "name": "aws-amplify",
            "path": "/root/.claude/skills/aws-amplify/SKILL.md"
        }
    ]
}
```

What it decided in this project:

| The skill says | Here |
| --- | --- |
| A new app starts on Gen 3, described by `amplify.jsonc` | `amplify.jsonc` |
| Try the backend on the local stack first | `aws amplifygen3 local run` applied the migration and ran the page and the checks |
| Tables go in `public`; every change is a new file in `migrations/`, and an applied one is never edited | `migrations/` |
| Only the publishable key may reach a browser | `vite.config.ts` puts in the backend address and that key at build time, and nothing else |
| The schema reaches production only after a checked `preview` | The same 37 checks passed on local, then preview, then production |

We left its usual path in one place. The skill adds row level policies for signed-in users. This app has no users, so visitors get no rights on the tables and call functions instead. The security lint therefore prints two `no_api_grant` warnings, for `things` and `stops`. They are intended.
