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

function ensureFolder(container, name) {
  let folder = findFolder(container, name);
  if (folder) return { folder: folder, created: false };
  folder = Notes.Folder({ name: name });
  container.folders.push(folder);
  return { folder: folder, created: true };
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

function listLoopRuns(loopFolder, prefix) {
  const runs = [];
  const subfolders = loopFolder.folders();
  for (let i = 0; i < subfolders.length; i++) {
    const sf = subfolders[i];
    const name = sf.name();
    if (name.indexOf(prefix) === 0) {
      runs.push({ name: name, modified: sf.notes.length > 0 ? sf.notes[0].modificationDate().toISOString() : null });
    }
  }
  runs.sort(function (a, b) {
    return b.name.localeCompare(a.name);
  });
  return runs;
}

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const ideaName = input.ideaName;
  const loopsFolderName = input.loopsFolder || "Loops";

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

  const loopsRoot = findFolder(ideaFolder, loopsFolderName);
  if (!loopsRoot) {
    return {
      data: {
        ideaName: ideaName,
        loopsFolder: loopsFolderName,
        exists: false,
        loops: [],
        message: 'No Loops folder yet. Create a loop with create_loop.',
      },
    };
  }

  const loops = [];
  const loopFolders = loopsRoot.folders();
  for (let i = 0; i < loopFolders.length; i++) {
    const lf = loopFolders[i];
    const defSubfolder = findFolder(lf, "Loop Definition.md");
    const defNote = defSubfolder
      ? findNoteInFolder(defSubfolder, "Loop Definition.md")
      : findNoteInFolder(lf, "Loop Definition.md");
    loops.push({
      name: lf.name(),
      hasDefinition: defNote !== null || defSubfolder !== null,
      runCount: listLoopRuns(lf, "Loop Run").length,
      recentRuns: listLoopRuns(lf, "Loop Run").slice(0, 5),
    });
  }

  loops.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });

  return {
    data: {
      ideaName: ideaName,
      loopsFolder: loopsFolderName,
      exists: true,
      loopCount: loops.length,
      loops: loops,
    },
  };
}

JSON.stringify(main(input));
