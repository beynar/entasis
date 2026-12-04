// The version history half of DocumentEditor: edytor's `VersionHistory` controller drawn with
// entasis (`DocumentEditorHistory.svelte`, which writes a local restore through
// `documentEditor.historyClient.ts`). DocumentEditor imports this module dynamically, the first
// time the panel opens, so an editor without `history` (or whose panel never opens) never loads it,
// nor edytor's history client; check:bundle-absent refuses a static import of it.
export { default as DocumentEditorHistory } from './DocumentEditorHistory.svelte';
