import { createSlice } from '@reduxjs/toolkit';

let toastSeq = 1;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    toasts: [],
  },
  reducers: {
    addToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
        if (state.toasts.length > 4) state.toasts.shift();
      },
      prepare(message, tone = 'neutral') {
        return {
          payload: {
            id: toastSeq++,
            message,
            tone,
          },
        };
      },
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
