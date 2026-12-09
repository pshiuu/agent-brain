# Commands

Daily use, and every command with its flags.

## Daily use

```bash
brain playbooks                          # list dev paths
brain new                                # asks: playbook, name, code directory
brain new new-website acme-site          # or pass them; creates ~/dev/acme-site + brief
#   -> then it offers to fill the brief in: here in the terminal (one question per
#      heading, enter to skip), or with phase one's agent, which asks and writes it.
#      Either way `## Stack` is where this project's stack lives.
cd ~/dev/acme-site
brain run                                # runs the next phase with the right agent
brain status                             # progress
brain idea "a firmware for my synth"     # a thought, not a project yet: write it down and talk
brain project archive <name>             # done with it: out of every list, record kept
brain auto                               # run phases back to back
brain open                               # free session with brain + memory loaded
brain open --engine codex
brain up                                 # bring the dev stack up and reach it from your browser
brain down                               # put it back down when you are done looking
brain evolve                             # apply the proposals you moved to ## Accepted
brain update                             # the base from upstream, merged with this brain's own commits
brain run design --engine codex --model <model>   # override for one run
```

Only `brain new` and `brain init` ask anything, and only for what you left out: run
either with its arguments — or from a script, or with `BRAIN_NONINTERACTIVE=1` — and
nothing is prompted (a scripted `brain new` leaves the brief as the template, for
phase one to ask about). `brain new` on a brain with no playbooks yet offers to copy an
example first, and asks for a client slug only when the playbook has a role that uses
one.

Existing code (rebuild, feature, audit): point `--dir` at the repo, or answer the
"code directory" prompt with it.

```bash
brain new rebuild-website acme-old --dir ~/dev/acme-old
brain new feature acme-booking --dir ~/dev/acme-site
```

Each run opens the agent interactively with a kickoff prompt, inside that project's
sandbox — full permission on the code, nothing outside it. When the agent has
finished the phase, exit the session; `brain` commits the memory and (in `auto`)
starts the next phase.

**Subscription limits.** On a Claude or ChatGPT subscription, both CLIs report what the
5-hour and weekly windows have left: Claude Code through its statusline, Codex in its
session log. `brain run` keeps the latest report in `memory/projects/.usage/<engine>.json`,
and the Studio and Admin overviews show it as one meter per window, with its reset time.
That works the same under sbx and the Docker driver. When a window reaches 100%,
the phase is stopped instead of idling until the timeout, its record says `rate_limited`, and
`brain run` / `brain auto` wait until the reset (the Studio shows "Usage limit · resumes
15:12"). Then the phase goes on in the same conversation (`claude --continue`,
`codex resume --last`). A run that would start on an engine already at its limit waits
without starting. Ctrl-C stops the wait; the next `brain run` still resumes the phase.
The meters are only as fresh as the last request an agent made.

## Every command and flag

`brain` with no arguments prints the same list. `init`, `playbooks`, `playbook`, `new`
and `lint` run from anywhere; the rest read the project's `project.env` and must run
from inside the project folder.

| command | flags | |
|---|---|---|
| `brain init` | — | builds both templates and loads them into sbx, syncs skills and `sandbox.conf`, `git init`s the brain, and starts `memory/` as its own repo when there is none |
| `brain playbooks` | — | your playbooks, each with the `> ` line from its `playbook.md` |
| `brain playbook new [name]` | `--engine claude\|codex`<br>`--model M`<br>`--effort L` | name the phases yourself, or have the `playbook-author` draft them. Asks for the name if you leave it out. The flags pick the drafting agent and skip those questions; they do nothing on the other route |
| `brain playbook draft <name>` | — | the cockpit's Draft button, in the Terminal window `brain watch` opens: the `playbook-author` works from `.drafts/playbook/<name>/REQUEST.md`, asks its questions there, and the cockpit shows and installs the draft. A second call revises the draft instead of starting over. For an installed playbook it is the Adjust button's round: the cockpit seeds the draft with the installed copy, and installing writes the revision over it |
| `brain playbook check <name>` | — | role exists in `roles.conf`, reviews and human gates have a fix-role, every phase has its `## ` section, description line present. `✗` and `·` like `brain lint`; exits 1 only on `✗` |
| `brain playbook analyse <name>` | `--engine claude\|codex`<br>`--model M`<br>`--effort L` | step one of improving a playbook, and all it does is analyse. Prints a scorecard per project that ran it, counted from the record (runs, minutes, dollars at the API list prices in `system/prices.conf`, FAIL rounds, findings each phase let through, what shipped open, attempts the host rejected). Then the `playbook-analyst` writes `knowledge/playbook-<name>.md` and files proposals under `## Open`. Nothing in `system/` changes. Step two is yours: accept or decline each proposal, then `brain playbook evolve <name>` |
| `brain playbook evolve <name>` | `--engine claude\|codex`<br>`--model M`<br>`--effort L` | `brain evolve` held to one playbook: applies only the accepted proposals that change it or its roles (read from each line's `[target]`), and leaves every other accepted line waiting for its own run. Refuses when nothing is accepted for it, and says so afterwards if the editor touched another playbook's accepted line |
| `brain role new [name]` | — | writes both halves a role needs: the `roles.conf` line (engine, model, effort) and `roles/<name>.md`. Write it yourself or have the `role-author` draft it. Refuses a name that already exists |
| `brain new [<playbook> <name>]` | `--dir PATH`<br>`--client SLUG` | asks for whatever you leave out. `--dir` defaults to `$DEV_DIR/<name>` and is where existing code goes; `--client` is slugified and seeds `memory/clients/<slug>/profile.md`. It makes a git repo only by cloning a template: otherwise the phase that writes the code makes one where the code is (`redesign-website`: `site/`, so `crawl/`, `brandkit/` and `design/` beside it are never committed) |
| `brain run [phase]` | `--engine claude\|codex`<br>`--model M`<br>`--effort L` | phase defaults to the next unfinished one. The flags override `roles.conf` for this one run |
| `brain auto` | — | `run` in a loop until the playbook finishes or something needs you. Waits at a human gate rather than stopping, and at a subscription's usage limit (Subscription limits, above). Exit code says which: `0` complete, `1` error, `2` a phase came back not done, `3` a ceiling stopped it. Complete, it removes the project's sandboxes unless it has `PORTS` ([running.md](running.md)) |
| `brain open` | `--engine`<br>`--model`<br>`--effort` | free session with the brain and this project's memory loaded. Defaults to claude and the engine's own default model |
| `brain up` | `[engine]` | publish this project's `PORTS` to the host and run its `DEV_UP`, so the site and its database are reachable at `localhost` between phases. Starts the sandbox if it is stopped |
| `brain down` | `[engine]` | stop this project's sandbox: the dev stack and the published ports go with it, the data stays in its volumes. `brain up` brings it all back |
| `brain evolve ["what to change"]` | `--engine`<br>`--model`<br>`--effort` | runs the `system-editor` role on the brain itself — the only command with `system/` writable. Applies the `## Accepted` section of `memory/proposals.md` — all of it, whichever playbook each line is for; `brain playbook evolve <name>` is the one-playbook form — and refuses to run when it is empty, unless you name the change yourself. Both warn and ask before editing a playbook that a project is partway through. Review with `git diff system` |
| `brain engine` | `ls`<br>`add <name>…`<br>`remove <name>` | the agents this brain runs, from `system/engines.conf`: `add` builds one's image and offers it to roles, `remove` refuses while a role runs on it. `install.sh` asks the first time |
| `brain secret set <name>` | `--oauth` | a key for the sandboxes: `anthropic`, `openai`, `google`, or an app's. `--oauth` signs in to a Claude or ChatGPT subscription instead. Kept by sbx, or under the Docker driver by its egress proxy; never in a sandbox |
| `brain config` | `get KEY`<br>`set KEY VALUE` | a setting in `system/brain.local.conf` |
| `brain update` | `--check` | the base from upstream: commits this brain's own changes to `system/` (what evolve and the cockpit wrote), refuses while a phase runs or with other uncommitted changes, then `git pull` (a merge, so this brain's own commits stay; it stops on a real conflict) and `./install.sh` again. `memory/` is not touched. `--check` only lists the commits it would bring. `brain watch` checks on its own every 6 hours and the cockpit shows a banner with an **Update** button |
| `brain status` | — | `✓` done, `✗` failed, `▸` running, `·` pending, each phase's open / waived / deferred defects, and which phase is next. Closes attempts whose launcher died first |
| `brain lint` | — | the memory wiki only. Exits 1 on `✗` lines, warns on `·` ones |
| `test/state.sh` | — | the phase state machine, without a sandbox: what runs next, when a phase is finished, and every way `brain auto` can stop. Run it after touching `bin/brain` |
| `brain approve [phase]` | `--defer ID` | turns the summary's verdict line into `RESULT: PASS` and keeps the rest. Every `OPEN` defect becomes `WAIVED`, `VERIFIED` when a fix round landed since and names it, or `DEFERRED` when you pass its id. Defaults to the next phase |
| `brain reject <phase> "..." ["..."]` | — | writes `RESULT: FAIL` plus your points as a numbered list and as `OPEN` defects the fixer must answer. Each argument is one item. Needs a fix-role on that phase |
| `brain idea "<text>"` | — | writes an idea down under its first words and, at a terminal, starts talking about it. No playbook, no phases, no gates: one role (`idea-partner`) in the idea's sandbox, which first reads every link in the idea (`brain-crawl`), researches, tries things in a scratch folder (`~/dev/ideas/<name>`, or `--dir` with `brain idea new`) and keeps `memory/projects/<name>/idea.md`, the living note, and `sources/`. What it learns about a tool or device goes into `memory/knowledge/` under the words of the brief's `## Stack`, so the next idea or project on the same thing reads it. `brain idea` alone lists them; `brain idea new "<text>" [--name N] [--dir PATH]` only writes it down; `--roles <think> <build>` gives it two roles of an app instead of the base's pair (the frappe app does, for an app it plans), and the base's take over again if that app is removed. `--here` or `--dir PATH` starts it in a folder you already work in: the agent reads what is there first (notes, `CLAUDE.md`, the git log, the code), works the way the folder works and never reorganises it, and deleting the idea never touches it. Before designing anything it looks for who did it already, clones the projects that matter into `refs/` and writes `sources/ref-<name>.md` for each (URL, commit, license, what to reuse). It uses every skill this brain installed and names the repository of one that is missing (Admin → Skills, then `brain sync-skills`) |
| `brain idea <name> ["what you bring"]` | `--fresh`<br>`--engine`<br>`--model`<br>`--effort` | a thinking session with the `idea-partner` role: it reads, asks one question at a time, researches and, once the answers no longer change it, writes `plan.md` with you (goal, approach, steps with their proof, what is left out). It changes nothing in the folder outside `refs/`, `crawl/` and `spikes/`; when it exits the host lists any other file that changed (git status in a repo) and the Studio shows the list. Carries on in the same conversation when the last session was a talk on the same agent (`--fresh` starts a new one). One bare word that names no idea is refused rather than turned into one |
| `brain idea build <name>` | `--engine`<br>`--model`<br>`--effort` | carries out `plan.md`, one step at a time, with the `idea-builder` role — a line of its own in `roles.conf`, so building can run on another agent or model than thinking. Refused while there is no plan. It ticks each step with its proof, asks before the next, and stops instead of improvising when the plan turns out wrong |
| `brain idea promote <name> <playbook>` | — | the idea has earned a real project: the same project and scratch folder, now run by that playbook. The note and the first brief move to the project's `sources/`, the idea's words go under the new brief's `## Goal` and its stack under `## Stack`, and `decisions.md` says where it came from |
| `brain idea archive <name>`<br>`brain idea rm <name>` | `--keep`<br>`--all` | `brain project archive` and `rm` for an idea. `rm` asks what goes: `--keep` leaves what it taught the wiki, `--all` deletes the pages only it backs and the scratch folder `brain idea` made (never a folder of your own) |
| `brain project archive <name>` | — | takes a project out of every list: its record moves to `memory/projects/.archive/<name>/` (local and untracked like every project's) and its sandboxes are removed. Refused while it runs. `brain project restore <name>` brings it back, `brain project list` shows the archive. The Studio's **Archive** and **Restore** stage `.end-request` in the project's folder for `brain watch` |
| `brain project rm <name>` | `--knowledge`<br>`--yes` | deletes a project's record, active or archived, for good; asks you to type its name unless `--yes`. Its code folder is never touched. What it taught the wiki stays, unless `--knowledge`: then the pages whose every `projects/` citation is this project go too (and leave `index.md`), committed to the memory repo, which is the undo. The Studio's **Delete** asks the same choice |
| `brain reopen <phase> "..." ["..."]` | — | sends the playbook back to `<phase>`: it and every later phase lose their `.done` (kept in the record) and run again. A work phase keeps its summary and gets your points appended. The way back from a gate with no fix-role |
| `brain watch` | `install`<br>`uninstall` | host-side bridge for the cockpit: creates the projects its New project form staged, opens a Terminal window (on Linux and WSL: a tmux window, `tmux attach -t brain`) running `brain run` or `brain auto` for its Run and verdict buttons (at most `BRAIN_MAX_PARALLEL` projects at once; the rest wait), `brain playbook draft` for its Draft button, `brain evolve` for Evolve, and commits what its Install button put into `system/`. Runs until you stop it. `install` makes it a login item (launchd on a Mac, a systemd user service on Linux and WSL) so nobody has to start it; `uninstall` removes that |
| `brain sync-skills` | — | re-links `system/skills/*`, installs `skills.list`, and removes anything not on the keep list |
| `brain sync-sandbox` | — | registers `sandbox.conf`'s MCP servers and applies its network rules |

The image tag is `<VERSION>-<hash of templates/>`, so editing anything under `templates/`
moves it on its own. A sandbox is built from the image once and never revisited, so when
the tag has moved under an existing one `brain run` says so and tells you how to rebuild —
otherwise a tool added to `templates/bin/` exists in the repo, in no image, and in no
sandbox, and every call to it fails silently.


Projects may share a code folder: `brain new frappe-feature invoice-export --dir /path/to/app`
keeps `invoice-export` as the project name. When more than one project uses the current
folder, choose with `BRAIN_PROJECT=invoice-export brain run`. Studio launches name the
project automatically and wait while another project has a phase running in that folder.
