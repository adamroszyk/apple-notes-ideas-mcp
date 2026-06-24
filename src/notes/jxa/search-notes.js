function getAccount(Notes, accountName) {
  try {
    return Notes.accounts.byName(accountName);
  } catch (e) {
    return Notes.defaultAccount;
  }
}

function findFolder(container, name) {
  try {
    const f = container.folders.byName(name);
    f.name();
    return f;
  } catch (e) {
    return null;
  }
}

function searchNotesInFolder(folder, query, scope, limit, results, ideaName) {
  const q = query.toLowerCase();
  const notes = folder.notes();
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const title = n.name();
    const plain = n.plaintext();
    const matchTitle = scope !== "body" && title.toLowerCase().indexOf(q) >= 0;
    const matchBody = scope !== "title" && plain.toLowerCase().indexOf(q) >= 0;
    if (matchTitle || matchBody) {
      results.push({
        id: n.id(),
        title: title,
        ideaName: ideaName,
        subfolder: folder.name(),
        modified: n.modificationDate().toISOString(),
        preview: plain.slice(0, 160),
      });
      if (results.length >= limit) return;
    }
  }
  const subfolders = folder.folders();
  for (let j = 0; j < subfolders.length; j++) {
    if (results.length >= limit) return;
    searchNotesInFolder(subfolders[j], query, scope, limit, results, ideaName);
  }
}

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const query = input.query || "";
  const scope = input.scope || "all";
  const limit = input.limit || 20;
  const ideaFilter = input.ideaName || null;

  if (!query.trim()) {
    return { error: "query is required", code: "INVALID_INPUT" };
  }

  const root = findFolder(account, rootName);
  if (!root) {
    return { error: 'Root folder "' + rootName + '" not found', code: "ROOT_MISSING" };
  }

  const results = [];
  const ideas = root.folders();

  for (let i = 0; i < ideas.length; i++) {
    if (results.length >= limit) break;
    const idea = ideas[i];
    if (ideaFilter && idea.name() !== ideaFilter) continue;
    searchNotesInFolder(idea, query, scope, limit, results, idea.name());
  }

  return {
    data: {
      query: query,
      count: results.length,
      results: results,
    },
  };
}

JSON.stringify(main(input));
