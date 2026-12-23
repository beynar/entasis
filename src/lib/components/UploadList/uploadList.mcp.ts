export const uploadListDescription = `
# UploadList

Files on their way to a server: one row per file with its icon, name, size and progress, and the buttons to cancel, retry or remove it. The list draws what the app tells it and reports what a person asks for; the app sends the files.

\`\`\`svelte
<script lang="ts">
  import { FileInput } from 'entasis/file-input';
  import { UploadList, type UploadListItem } from 'entasis/upload-list';

  type Upload = UploadListItem & { file: File; request?: XMLHttpRequest };
  let uploads = $state<Upload[]>([]);

  const send = (upload: Upload) => {
    const request = new XMLHttpRequest();
    Object.assign(upload, { request, status: 'uploading', progress: 0, error: undefined });
    request.upload.onprogress = ({ loaded, total }) => (upload.progress = (loaded / total) * 100);
    request.onload = () => {
      if (request.status < 300) upload.status = 'uploaded';
      else Object.assign(upload, { status: 'failed', error: 'The server refused the file' });
    };
    request.onerror = () => Object.assign(upload, { status: 'failed', error: 'Connection lost' });
    request.open('POST', '/api/files');
    request.send(upload.file);
  };

  const add = (files: File[] | null) => {
    for (const file of files ?? []) {
      uploads.push({ id: crypto.randomUUID(), file, status: 'pending' });
      // Read back from the state, so that its progress is followed.
      send(uploads[uploads.length - 1]);
    }
  };
  const remove = (upload: Upload) => {
    upload.request?.abort();
    uploads = uploads.filter(({ id }) => id !== upload.id);
  };
</script>

<!-- The input keeps no file: its value stays empty, and each choice goes to the list. -->
<FileInput
  mode="multiple"
  label="Files"
  types={[]}
  maxFiles={Infinity}
  showFiles={false}
  bind:value={() => [], add}
/>
<UploadList items={uploads} onCancel={remove} onRetry={send} onRemove={remove} />
\`\`\`

## Items

Each item has a stable \`id\`, a \`file\` (a \`File\`, or \`{ name, size, type }\` for one that is already on the server) and a \`status\`:

| \`status\` | Row | Button |
| --- | --- | --- |
| \`pending\` | "Pending" | cancel |
| \`uploading\` | a bar and the percentage of \`progress\` (0 to 100); without \`progress\`, a bar that moves without saying how far it is | cancel |
| \`uploaded\` | a check and "Uploaded" | remove |
| \`failed\` | \`error\`, or "Failed" | retry, remove |

A button shows only when its callback is given; without \`onCancel\`, a file on its way offers \`onRemove\`. Each callback receives the item, with the fields the app added to it. An empty \`items\` draws an empty list: render something else, or nothing, in its place.

## Look

\`variant\` is \`bordered\` (one framed surface) or \`plain\`. \`size\` scales text, icons and buttons, and \`density\` the whitespace around a row. A row keeps its height from the first byte to the last, so nothing below moves while files are sent. \`icon\` replaces the file's icon, for a thumbnail, and \`actions\` adds buttons before the built-in ones; both receive \`{ item }\`.

## Accessibility

The list is named by \`label\` ("Uploads"), each progress bar and each button by its file. The end of an upload, good or bad, is announced politely; its progress is not. When a pressed button leaves with its row, the focus goes to what is left of the row, then to the row that took its place.
`;
