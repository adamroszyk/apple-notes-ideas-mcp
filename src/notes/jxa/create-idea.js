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

function ensureFolder(Notes, container, name) {
  let folder = findFolder(container, name);
  if (folder) return { folder: folder, created: false };
  folder = Notes.Folder({ name: name });
  container.folders.push(folder);
  return { folder: folder, created: true };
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
    return { error: 'Root folder "' + rootName + '" not found. Call setup_root_folder first.', code: "ROOT_MISSING" };
  }

  const ensured = ensureFolder(Notes, root, ideaName);
  return {
    data: {
      ideaName: ideaName,
      created: ensured.created,
      rootFolder: rootName,
      message: ensured.created
        ? 'Created idea folder "' + ideaName + '" under "' + rootName + '"'
        : 'Idea folder "' + ideaName + '" already exists',
    },
  };
}

JSON.stringify(main(input));
