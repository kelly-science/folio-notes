// Completed stroke objects and their point arrays are immutable; edits replace
// them. Freeze the mutable record/page/array containers, not every point.
// IndexedDB still serializes the record once when it writes the transaction.
export function recordSnapshot(record){return {...record,pages:record.pages?.map(p=>({...p,strokes:p.strokes.slice()}))}}
