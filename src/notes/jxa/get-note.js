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

function findNoteInFolder(folder, title) {
  try {
    const n = folder.notes.byName(title);
    n.name();
    return n;
  } catch (e) {
    return null;
  }
}

function searchNotesInFolder(folder, query, scope, limit, results) {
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
        folder: folder.name(),
        modified: n.modificationDate().toISOString(),
        preview: plain.slice(0, 160),
      });
      if (results.length >= limit) return;
    }
  }
  const subfolders = folder.folders();
  for (let j = 0; j < subfolders.length; j++) {
    if (results.length >= limit) return;
    searchNotesInFolder(subfolders[j], query, scope, limit, results);
  }
}

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const ideaName = input.ideaName;
  const noteTitle = input.noteTitle;
  const maxChars = input.maxChars || 10000;

  if (!ideaName || !noteTitle) {
    return { error: "ideaName and noteTitle are required", code: "INVALID_INPUT" };
  }

  const root = findFolder(account, rootName);
  if (!root) {
    return { error: 'Root folder "' + rootName + '" not found', code: "ROOT_MISSING" };
  }

  const ideaFolder = findFolder(root, ideaName);
  if (!ideaFolder) {
    return { error: 'Idea folder "' + ideaName + '" not found', code: "IDEA_MISSING" };
  }

  const noteSubfolder = findFolder(ideaFolder, noteTitle);
  if (!noteSubfolder) {
    return { error: 'Note subfolder "' + noteTitle + '" not found under idea "' + ideaName + '"', code: "NOTE_MISSING" };
  }

  const note = findNoteInFolder(noteSubfolder, noteTitle);
  if (!note) {
    return { error: 'Note "' + noteTitle + '" not found in subfolder', code: "NOTE_MISSING" };
  }

  const bodyHtml = note.body();
  const plain = note.plaintext();
  const truncated = plain.length > maxChars;

  return {
    data: {
      id: note.id(),
      ideaName: ideaName,
      title: note.name(),
      bodyHtml: bodyHtml,
      bodyPlain: truncated ? plain.slice(0, maxChars) : plain,
      truncated: truncated,
      modified: note.modificationDate().toISOString(),
      created: note.creationDate().toISOString(),
    },
  };
}

JSON.stringify(main(input));
