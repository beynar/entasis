export const aiFilePreviewDescription = `
# AI file preview

Import from \`entasis/ai-file-preview\`.

AIFilePreview displays a File or file metadata, a name, preview URL, upload status, and errors. The size on file metadata is a byte count. The size and the status are written in the \`I18n\` locale: base 1024, its number format and unit words (\`1.5 KB\`, \`1,5 Ko\`), the same as FileInput and the AIComposer size limit. A file without a preview, and an image the browser cannot decode (HEIC outside Safari), shows the \`FileFormat\` of its name or type. onRemove and onRetry report the corresponding actions. It inherits native div attributes and accepts theme overrides for its preview parts.
`;
