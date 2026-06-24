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
  if (folder) return folder;
  folder = Notes.Folder({ name: name });
  container.folders.push(folder);
  return folder;
}

function folderExists(container, name) {
  return findFolder(container, name) !== null;
}

function main(input) {
  const Notes = Application("Notes");
  Notes.includeStandardAdditions = true;
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";

  let root = findFolder(account, rootName);
  let created = false;
  if (!root) {
    root = Notes.Folder({ name: rootName });
    account.folders.push(root);
    created = true;
  }

  return {
    data: {
      rootFolder: rootName,
      created,
      exists: true,
      account: account.name(),
      message: created
        ? 'Created root folder "' + rootName + '" in ' + account.name()
        : 'Root folder "' + rootName + '" already exists',
    },
  };
}

JSON.stringify(main(input));
