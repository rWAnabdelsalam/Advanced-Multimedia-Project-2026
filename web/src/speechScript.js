// The spoken script now comes ready from the backend (backend/narration.py, wording in
// data/narration_ar.json): a short, conversational Egyptian explanation, not the whole screen.

// Input: the backend result. Output: the plain text to read aloud.
export function speechScript(result) {
  return result.spoken_ar.replace(/[•*#_>`]/g, "");
}
