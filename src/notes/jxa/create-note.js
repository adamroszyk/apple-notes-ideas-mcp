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

function markdownToHtml(body) {
  if (!body) return "<div></div>";
  if (body.indexOf("<") >= 0 && body.indexOf(">") >= 0) return body;
  const escaped = body
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const lines = escaped.split("\n");
  const htmlParts = [];
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      continue;
    }
    if (line.match(/^#+\s/)) {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      const level = line.match(/^(#+)/)[1].length;
      const text = line.replace(/^#+\s*/, "");
      htmlParts.push("<h" + Math.min(level, 3) + ">" + text + "</h" + Math.min(level, 3) + ">");
    } else if (line.match(/^-\s+/)) {
      if (!inList) {
        htmlParts.push("<ul>");
        inList = true;
      }
      const item = line.replace(/^-\s+\[ \]\s*/, "").replace(/^-\s+\[x\]\s*/i, "").replace(/^-\s+/, "");
      htmlParts.push("<li>" + item + "</li>");
    } else {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      htmlParts.push("<div>" + line + "</div>");
    }
  }
  if (inList) htmlParts.push("</ul>");
  return htmlParts.join("");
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

function main(input) {
  const Notes = Application("Notes");
  const account = getAccount(Notes, input.account || "iCloud");
  const rootName = input.rootFolder || "Apple Notes";
  const ideaName = input.ideaName;
  const noteTitle = input.noteTitle;
  const body = input.body || "";
  const parentPath = input.parentPath || null;

  if (!ideaName || !noteTitle) {
    return { error: "ideaName and noteTitle are required", code: "INVALID_INPUT" };
  }

  const root = findFolder(account, rootName);
  if (!root) {
    return { error: 'Root folder "' + rootName + '" not found', code: "ROOT_MISSING" };
  }

  const ideaFolder = findFolder(root, ideaName);
  if (!ideaFolder) {
    return { error: 'Idea folder "' + ideaName + '" not found. Create it with create_idea first.', code: "IDEA_MISSING" };
  }

  let parent = ideaFolder;
  if (parentPath) {
    const parts = parentPath.split("/").filter(function (p) {
      return p.length > 0;
    });
    for (let i = 0; i < parts.length; i++) {
      const ensured = ensureFolder(Notes, parent, parts[i]);
      parent = ensured.folder;
    }
  }

  const subfolderResult = ensureFolder(Notes, parent, noteTitle);
  const noteFolder = subfolderResult.folder;
  let note = findNoteInFolder(noteFolder, noteTitle);
  let noteCreated = false;

  if (!note) {
    note = Notes.Note({ name: noteTitle, body: markdownToHtml(body) });
    noteFolder.notes.push(note);
    noteCreated = true;
  } else if (body) {
    note.body = markdownToHtml(body);
  }

  return {
    data: {
      ideaName: ideaName,
      noteTitle: noteTitle,
      subfolderCreated: subfolderResult.created,
      noteCreated: noteCreated,
      id: note.id(),
      path: parentPath ? ideaName + "/" + parentPath + "/" + noteTitle : ideaName + "/" + noteTitle,
      message:
        "Note subfolder and note '" +
        noteTitle +
        "' " +
        (noteCreated ? "created" : "updated") +
        " under idea '" +
        ideaName +
        "'",
    },
  };
}

JSON.stringify(main(input));
