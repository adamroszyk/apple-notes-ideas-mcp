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

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const root = findFolder(account, rootName);

  if (!root) {
    return { error: 'Root folder "' + rootName + '" not found. Call setup_root_folder first.', code: "ROOT_MISSING" };
  }

  const folders = root.folders();
  const ideas = [];
  for (let i = 0; i < folders.length; i++) {
    const f = folders[i];
    ideas.push({
      name: f.name(),
      noteSubfolderCount: f.folders.length,
      noteCount: f.notes.length,
    });
  }

  ideas.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });

  return {
    data: {
      rootFolder: rootName,
      account: account.name(),
      ideaCount: ideas.length,
      ideas: ideas,
    },
  };
}

JSON.stringify(main(input));
