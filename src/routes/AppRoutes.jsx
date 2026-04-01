import { BrowserRouter, Routes, Route } from "react-router-dom";
import HotelLogin from "../pages/HotelLogin";
import AdminDashboard from "../pages/AdminDashboard";
import HotelDashboard from "../pages/HotelDashboard";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HotelLogin />} />
        <Route path="/login" element={<HotelLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/hotel/login" element={<HotelLogin />} />
        <Route path="/hotel/dashboard" element={<HotelDashboard />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;