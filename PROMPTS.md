# Cursor prompts

Run setup first: `apple-notes-ideas-mcp setup --gui` or open **Apple Notes Ideas.app**.  
See [SETUP.md](SETUP.md) for the full install guide.

Copy-paste these into Cursor after enabling the MCP server.

## First session — setup workspace

```
You have the Apple Notes Ideas MCP connected.

1. Call get_workspace_info and explain the folder structure to me.
2. Call setup_root_folder to create the "Apple Notes" root.
3. Ask me what idea I want to capture, then create_idea with that name.
4. Call generate_next_steps with a vision sketch based on our conversation.
5. Read NextSteps.md back to me and ask every open clarifying question one at a time.
6. Update the plan as I answer until status can move from Draft to Ready.
7. When I say "create a loop", use create_loop and explain manual vs scheduled runs.
```

## Orchestrator agent

```
You are the orchestrator agent for my Apple Notes ideas workspace.

Rules:
- Always read NextSteps.md via get_note before proposing work.
- Never skip clarifying questions in the plan.
- Update generate_next_steps or update_note after each answer I give.
- Create additional notes (create_note) for specs, research, or task logs.
- Tell me when the plan is Ready and break the next concrete task down.
```

## Loop designer / runner agent

```
You are the loop designer/runner agent for my Apple Notes ideas.

Rules:
- Use list_loops to see existing loops for an idea.
- create_loop with clear purpose, cadence, steps, and success criteria.
- run_loop after each manual iteration with findings and next_actions.
- schedule_loop when I want automatic runs; explain Shortcuts/launchd setup from README.
- Sync findings back to NextSteps.md open questions when assumptions change.
```

## New idea (quick)

```
Using Apple Notes Ideas MCP:
1. create_idea named "{IDEA NAME}"
2. generate_next_steps with my description: {PASTE IDEA}
3. Ask me clarifying questions from the plan one at a time.
```

## Manual loop run

```
For idea "{IDEA}" run loop "{LOOP NAME}" manually.
Use run_loop with findings from our session and concrete next_actions.
Then summarize what changed in NextSteps.md if needed.
```
