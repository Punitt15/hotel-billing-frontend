import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  hotel: null,
  userRole: '',
  bills: [],
  currentPage: 1,
  totalPages: 1,
  totalBills: 0,
  billsPerPage: 10,
  arrivalDateFilter: "",
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setHotelData: (state, action) => {
      // Deep equal check can be handled by the consumer, or we just rely on RTK's built-in immer but we can do a simple check
      if (JSON.stringify(state.hotel) !== JSON.stringify(action.payload)) {
        state.hotel = action.payload;
        state.userRole = action.payload?.role || 'hotel';
      }
    },
    setBillsData: (state, action) => {
      const { bills, pagination } = action.payload;
      
      if (JSON.stringify(state.bills) !== JSON.stringify(bills)) {
        state.bills = bills;
      }
      
      if (pagination) {
        state.totalPages = pagination.totalPages;
        state.currentPage = pagination.currentPage;
        state.totalBills = pagination.totalBills;
      } else {
        // Fallback if pagination object isn't present
        state.totalBills = bills?.length || 0;
      }
    },
    setFilters: (state, action) => {
      if (action.payload.arrivalDateFilter !== undefined) {
        state.arrivalDateFilter = action.payload.arrivalDateFilter;
      }
      if (action.payload.currentPage !== undefined) {
        state.currentPage = action.payload.currentPage;
      }
    },
    clearDashboard: (state) => {
      return initialState;
    }
  }
});

export const { setHotelData, setBillsData, setFilters, clearDashboard } = dashboardSlice.actions;
export default dashboardSlice.reducer;
