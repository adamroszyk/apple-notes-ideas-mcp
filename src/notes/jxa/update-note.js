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
  const body = input.body;
  const mode = input.mode || "replace";
  const newTitle = input.newTitle;

  if (!ideaName || !noteTitle || body === undefined) {
    return { error: "ideaName, noteTitle, and body are required", code: "INVALID_INPUT" };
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
    return { error: 'Note subfolder "' + noteTitle + '" not found', code: "NOTE_MISSING" };
  }

  const note = findNoteInFolder(noteSubfolder, noteTitle);
  if (!note) {
    return { error: 'Note "' + noteTitle + '" not found', code: "NOTE_MISSING" };
  }

  if (mode === "append") {
    const existing = note.plaintext();
    note.body = markdownToHtml(existing + "\n\n" + body);
  } else {
    note.body = markdownToHtml(body);
  }

  if (newTitle && newTitle !== noteTitle) {
    note.name = newTitle;
  }

  return {
    data: {
      id: note.id(),
      title: note.name(),
      mode: mode,
      message: "Note updated successfully",
    },
  };
}

JSON.stringify(main(input));
