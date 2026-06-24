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

function noteSummary(note) {
  return {
    id: note.id(),
    title: note.name(),
    modified: note.modificationDate().toISOString(),
    preview: note.plaintext().slice(0, 200),
  };
}

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const ideaName = input.ideaName;

  if (!ideaName) {
    return { error: "ideaName is required", code: "INVALID_INPUT" };
  }

  const root = findFolder(account, rootName);
  if (!root) {
    return { error: 'Root folder "' + rootName + '" not found', code: "ROOT_MISSING" };
  }

  const ideaFolder = findFolder(root, ideaName);
  if (!ideaFolder) {
    return { error: 'Idea folder "' + ideaName + '" not found', code: "IDEA_MISSING" };
  }

  const noteSubfolders = [];
  const subfolders = ideaFolder.folders();
  for (let i = 0; i < subfolders.length; i++) {
    const sf = subfolders[i];
    const notes = sf.notes();
    const noteList = [];
    for (let j = 0; j < notes.length; j++) {
      noteList.push(noteSummary(notes[j]));
    }
    noteSubfolders.push({
      name: sf.name(),
      notes: noteList,
    });
  }

  const directNotes = [];
  const topNotes = ideaFolder.notes();
  for (let k = 0; k < topNotes.length; k++) {
    directNotes.push(noteSummary(topNotes[k]));
  }

  noteSubfolders.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });

  return {
    data: {
      ideaName: ideaName,
      noteSubfolders: noteSubfolders,
      directNotes: directNotes,
      loopsFolder: findFolder(ideaFolder, input.loopsFolder || "Loops") ? (input.loopsFolder || "Loops") : null,
    },
  };
}

JSON.stringify(main(input));
