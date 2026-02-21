import { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

const HotelDashboard = () => {
  const [bills, setBills] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [newBill, setNewBill] = useState({
    guestName: "",
    roomNo: "",
    arrivalDate: "",
    departureDate: "",
    roomRent: "",
    extraCharges: "",
    miscellaneous: "",
    cgst: 2.5,
    sgst: 2.5,
    discount: "",
    advance: "",
    totalAmount: ""
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);
  const [billsPerPage] = useState(10);
  const navigate = useNavigate();

  const formatDate = (date) => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const fetchHotelDetails = async () => {
    try {
      // Get hotel details from login API response stored in localStorage
      const token = localStorage.getItem("token");
      const hotelData = localStorage.getItem("hotelData");
      
      if (hotelData) {
        const hotel = JSON.parse(hotelData);
        setHotel(hotel);
        localStorage.setItem("hotelName", hotel.name); // Store for future use
      } else if (token) {
        // Fallback: try to fetch hotel details from API
        try {
          const res = await api.get("/hotel/details");
          setHotel(res.data);
          localStorage.setItem("hotelName", res.data.name);
        } catch (apiErr) {
          console.error("Failed to fetch hotel details from API:", apiErr);
          // Use fallback hotel name
          setHotel({ name: "Hotel" });
        }
      }
    } catch (err) {
      console.error("Failed to fetch hotel details:", err);
      setHotel({ name: "Hotel" });
    }
  };

  const fetchBills = async (page = 1) => {
    try {
      const res = await api.get(`/bills?page=${page}&limit=${billsPerPage}`);
      
      // Handle different response structures
      if (res.data && res.data.bills && Array.isArray(res.data.bills)) {
        setBills(res.data.bills);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setCurrentPage(res.data.pagination?.currentPage || page);
        setTotalBills(res.data.pagination?.totalBills || res.data.bills.length);
      } else if (Array.isArray(res.data)) {
        // Fallback if API returns just array of bills
        setBills(res.data);
        setTotalPages(1);
        setCurrentPage(page);
        setTotalBills(res.data.length);
      } else {
        // Fallback for empty or unexpected response
        setBills([]);
        setTotalPages(1);
        setCurrentPage(page);
        setTotalBills(0);
      }
    } catch (err) {
      console.error("Failed to fetch bills:", err);
      // Set fallback values on error
      setBills([]);
      setTotalPages(1);
      setCurrentPage(page);
      setTotalBills(0);
    }
  };

  const calculateTotalAmount = (bill) => {
    const roomRent = parseFloat(bill.roomRent) || 0;
    const extraCharges = parseFloat(bill.extraCharges) || 0;
    const miscellaneous = parseFloat(bill.miscellaneous) || 0;
    const discount = parseFloat(bill.discount) || 0;
    const advance = parseFloat(bill.advance) || 0;
    
    const subtotal = roomRent + extraCharges + miscellaneous;
    const cgstAmount = subtotal * (parseFloat(bill.cgst) / 100);
    const sgstAmount = subtotal * (parseFloat(bill.sgst) / 100);
    const totalWithTax = subtotal + cgstAmount + sgstAmount;
    const finalTotal = totalWithTax - discount - advance;
    
    return {
      subtotal: subtotal.toFixed(2),
      cgstAmount: cgstAmount.toFixed(2),
      sgstAmount: sgstAmount.toFixed(2),
      totalWithTax: totalWithTax.toFixed(2),
      finalTotal: finalTotal.toFixed(2)
    };
  };

  const createBill = async () => {
    if (!newBill.guestName || !newBill.roomRent) {
      alert("Please fill in all required fields");
      return;
    }
    
    const calculated = calculateTotalAmount(newBill);
    const billToSubmit = {
      ...newBill,
      roomRent: parseFloat(newBill.roomRent) || 0,
      extraCharges: parseFloat(newBill.extraCharges) || 0,
      miscellaneous: parseFloat(newBill.miscellaneous) || 0,
      cgst: parseFloat(newBill.cgst) || 2.5,
      sgst: parseFloat(newBill.sgst) || 2.5,
      discount: parseFloat(newBill.discount) || 0,
      advance: parseFloat(newBill.advance) || 0,
      totalAmount: parseFloat(calculated.finalTotal)
    };
    
    await api.post("/bills", billToSubmit);
    fetchBills(currentPage);
    // Clear form after successful creation
    setNewBill({
      guestName: "",
      roomNo: "",
      arrivalDate: "",
      departureDate: "",
      roomRent: "",
      extraCharges: "",
      miscellaneous: "",
      cgst: 2.5,
      sgst: 2.5,
      discount: "",
      advance: "",
      totalAmount: ""
    });
    setShowCreateForm(false);
  };

  const deleteBill = async (billId) => {
    if (window.confirm("Are you sure you want to delete this bill?")) {
      await api.delete(`/bills/${billId}`);
      fetchBills(currentPage);
    }
  };

  const viewBillDetails = (bill) => {
    setSelectedBill(bill);
    setIsModalOpen(true);
  };

  const previewBill = (bill) => {
    // This will open a new window with bill preview
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bill Preview</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
            .bill-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .customer-info { margin-bottom: 20px; }
            .bill-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .bill-table th, .bill-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .bill-table th { background-color: #f2f2f2; }
            .total { text-align: right; font-weight: bold; font-size: 18px; }
            .footer { text-align: center; margin-top: 30px; font-style: italic; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${hotel?.name || 'Hotel'}</h1>
            <p>${hotel?.address || 'Hotel Address'}</p>
            <p>Phone: ${hotel?.phone || 'N/A'}</p>
            ${hotel?.gstNumber ? `<p>GST: ${hotel.gstNumber}</p>` : ''}
          </div>
          
          <div class="bill-info">
            <div>
              <p><strong>Bill Number:</strong> #${bill.billNumber || 'N/A'}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <div>
              <p><strong>Status:</strong> ${bill.status || 'pending'}</p>
            </div>
          </div>
          
          <div class="customer-info">
            <p><strong>Guest Name:</strong> ${bill.guestName}</p>
            ${bill.roomNumber ? `<p><strong>Room Number:</strong> ${bill.roomNumber}</p>` : ''}
            ${bill.arrivalDate ? `<p><strong>Arrival:</strong> ${new Date(bill.arrivalDate).toLocaleDateString()}</p>` : ''}
            ${bill.departureDate ? `<p><strong>Departure:</strong> ${new Date(bill.departureDate).toLocaleDateString()}</p>` : ''}
          </div>
          
          <table class="bill-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Room Charges</td>
                <td>₹${bill.totalAmount}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="total">
            <p>Total Amount: ₹${bill.totalAmount}</p>
          </div>
          
          <div class="footer">
            <p>Thank you for staying with us!</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedBill(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("hotelName");
    navigate("/");
  };

  const handlePageChange = (page) => {
    fetchBills(page);
  };

  useEffect(() => {
    fetchHotelDetails();
    fetchBills(1);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Hi {hotel?.name || 'Hotel'} team,
                </h1>
                <h2 className="text-sm text-gray-500">Welcome to your dashboard</h2>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors duration-200 font-medium flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards - Only 2 cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 rounded-lg p-3 mr-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Bills</p>
                <p className="text-2xl font-bold text-gray-900">{totalBills}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-green-100 rounded-lg p-3 mr-4">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{(bills || []).reduce((sum, bill) => sum + (parseFloat(bill.totalAmount) || 0), 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bills List Section - Full Width */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                Recent Bills
                <span className="ml-2 text-sm font-normal text-gray-500">
                  Page {currentPage} of {totalPages} ({totalBills} total bills)
                </span>
              </h2>
              
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors duration-200 font-medium flex items-center"
                style={{ backgroundColor: '#16a34a', color: 'white' }}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                {showCreateForm ? 'Hide Form' : 'Create Bill'}
              </button>
            </div>
          </div>
          
          <div className="p-6">
            {bills.length === 0 ? (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No bills found</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by generating your first bill.</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {bills.map((bill) => (
                    <div key={bill._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-medium text-gray-900">Bill #{bill.billNumber || 'N/A'}</h3>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              bill.status === 'paid' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {bill.status || 'pending'}
                            </span>
                          </div>
                          
                          <div className="mt-2 space-y-1">
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Guest:</span> {bill.guestName}
                            </p>
                            {bill.roomNumber && (
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Room:</span> {bill.roomNumber}
                              </p>
                            )}
                            <p className="text-lg font-bold text-green-600">
                              ₹{bill.totalAmount}
                            </p>
                            {bill.arrivalDate && (
                              <p className="text-sm text-gray-500">
                                <span className="font-medium">Arrival:</span> {new Date(bill.arrivalDate).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => previewBill(bill)}
                            className="bg-purple-600 text-white py-1 px-3 rounded text-sm hover:bg-purple-700 transition-colors duration-200"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => viewBillDetails(bill)}
                            className="bg-blue-600 text-white py-1 px-3 rounded text-sm hover:bg-blue-700 transition-colors duration-200"
                          >
                            View
                          </button>
                          <button
                            onClick={() => deleteBill(bill._id)}
                            className="bg-red-600 text-white py-1 px-3 rounded text-sm hover:bg-red-700 transition-colors duration-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 flex justify-center">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-3 py-1 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                      >
                        Previous
                      </button>
                      
                      {[...Array(totalPages)].map((_, index) => (
                        <button
                          key={index + 1}
                          onClick={() => handlePageChange(index + 1)}
                          className={`px-3 py-1 rounded border text-sm ${
                            currentPage === index + 1
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {index + 1}
                        </button>
                      ))}
                      
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Create Bill Form - Overlay */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-40">
            <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto">
              {/* Header with Close Button on Top Right */}
              <div className="sticky top-0 bg-white border-b border-gray-200 p-6 z-10">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Generate New Bill</h2>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              
              <div className="flex flex-row">
                {/* Left Side - Form */}
                <div className="flex-1 p-6 border-r border-gray-200 min-w-0">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Bill Details</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name *</label>
                      <input
                        type="text"
                        placeholder="Enter guest name"
                        value={newBill.guestName}
                        onChange={(e) => setNewBill({ ...newBill, guestName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                      <input
                        type="text"
                        placeholder="Enter room number"
                        value={newBill.roomNo}
                        onChange={(e) => setNewBill({ ...newBill, roomNo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Arrival Date</label>
                        <input
                          type="date"
                          value={newBill.arrivalDate}
                          onChange={(e) => setNewBill({ ...newBill, arrivalDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Departure Date</label>
                        <input
                          type="date"
                          value={newBill.departureDate}
                          onChange={(e) => setNewBill({ ...newBill, departureDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Room Rent *</label>
                      <input
                        type="number"
                        placeholder="Enter room rent"
                        value={newBill.roomRent}
                        onChange={(e) => setNewBill({ ...newBill, roomRent: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Extra Charges (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.extraCharges}
                          onChange={(e) => setNewBill({ ...newBill, extraCharges: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Miscellaneous (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.miscellaneous}
                          onChange={(e) => setNewBill({ ...newBill, miscellaneous: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">CGST (%)</label>
                        <select
                          value={newBill.cgst}
                          onChange={(e) => setNewBill({ ...newBill, cgst: parseFloat(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        >
                          <option value={2.5}>2.5%</option>
                          <option value={4}>4%</option>
                          <option value={6}>6%</option>
                          <option value={9}>9%</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">SGST (%)</label>
                        <select
                          value={newBill.sgst}
                          onChange={(e) => setNewBill({ ...newBill, sgst: parseFloat(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        >
                          <option value={2.5}>2.5%</option>
                          <option value={4}>4%</option>
                          <option value={6}>6%</option>
                          <option value={9}>9%</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Discount (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.discount}
                          onChange={(e) => setNewBill({ ...newBill, discount: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Advance (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.advance}
                          onChange={(e) => setNewBill({ ...newBill, advance: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        />
                      </div>
                    </div>
                    
                    <button
                      onClick={createBill}
                      className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors duration-200 font-medium"
                      style={{ backgroundColor: '#16a34a', color: 'white' }}
                    >
                      Generate Bill
                    </button>
                  </div>
                </div>
                
                {/* Right Side - Bill Preview */}
                <div className="flex-1 p-6 bg-gray-50">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Bill Preview</h3>
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    {/* Hotel Header */}
                    <div className="text-center border-b-2 border-gray-800 pb-4 mb-4">
                      <h1 className="text-2xl font-bold text-gray-900">{hotel?.name || 'Hotel Name'}</h1>
                      <p className="text-sm text-gray-600 mt-1">{hotel?.address || 'Hotel Address'}</p>
                      <p className="text-sm text-gray-600">Phone: {hotel?.phone || 'N/A'}</p>
                      {hotel?.gstNumber && <p className="text-sm text-gray-600">GST: {hotel.gstNumber}</p>}
                    </div>
                    
                    {/* Bill Info */}
                    <div className="flex justify-between mb-4">
                      <div>
                        <p className="text-sm text-gray-600">Bill Number:</p>
                        <p className="font-medium">#AUTO</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Date:</p>
                        <p className="font-medium">{formatDate(new Date())}</p>
                      </div>
                    </div>
                    
                    {/* Customer Info */}
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">Guest Details:</p>
                      <p className="font-medium">{newBill.guestName || 'Guest Name'}</p>
                      <p className="text-sm">Room: {newBill.roomNo || 'N/A'}</p>
                      {newBill.arrivalDate && <p className="text-sm">Arrival: {formatDate(newBill.arrivalDate)}</p>}
                      {newBill.departureDate && <p className="text-sm">Departure: {formatDate(newBill.departureDate)}</p>}
                    </div>
                    
                    {/* Bill Items Table */}
                    <table className="w-full border-collapse mb-4">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2">Description</th>
                          <th className="text-right py-2">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {newBill.roomRent && (
                          <tr className="border-b">
                            <td className="py-2">Room Charges</td>
                            <td className="text-right">₹{parseFloat(newBill.roomRent).toFixed(2)}</td>
                          </tr>
                        )}
                        {newBill.extraCharges && parseFloat(newBill.extraCharges) > 0 && (
                          <tr className="border-b">
                            <td className="py-2">Extra Charges</td>
                            <td className="text-right">₹{parseFloat(newBill.extraCharges).toFixed(2)}</td>
                          </tr>
                        )}
                        {newBill.miscellaneous && parseFloat(newBill.miscellaneous) > 0 && (
                          <tr className="border-b">
                            <td className="py-2">Miscellaneous</td>
                            <td className="text-right">₹{parseFloat(newBill.miscellaneous).toFixed(2)}</td>
                          </tr>
                        )}
                        {(newBill.roomRent || newBill.extraCharges || newBill.miscellaneous) && (
                          <>
                            <tr className="border-b">
                              <td className="py-2">Subtotal</td>
                              <td className="text-right">₹{calculateTotalAmount(newBill).subtotal}</td>
                            </tr>
                            <tr className="border-b">
                              <td className="py-2">CGST ({newBill.cgst}%)</td>
                              <td className="text-right">₹{calculateTotalAmount(newBill).cgstAmount}</td>
                            </tr>
                            <tr className="border-b">
                              <td className="py-2">SGST ({newBill.sgst}%)</td>
                              <td className="text-right">₹{calculateTotalAmount(newBill).sgstAmount}</td>
                            </tr>
                            {newBill.discount && parseFloat(newBill.discount) > 0 && (
                              <tr className="border-b">
                                <td className="py-2">Discount</td>
                                <td className="text-right text-red-600">-₹{parseFloat(newBill.discount).toFixed(2)}</td>
                              </tr>
                            )}
                            {newBill.advance && parseFloat(newBill.advance) > 0 && (
                              <tr className="border-b">
                                <td className="py-2">Advance</td>
                                <td className="text-right text-red-600">-₹{parseFloat(newBill.advance).toFixed(2)}</td>
                              </tr>
                            )}
                          </>
                        )}
                      </tbody>
                    </table>
                    
                    {/* Total */}
                    <div className="border-t-2 border-gray-800 pt-2">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold">Total Amount:</span>
                        <span className="text-xl font-bold text-green-600">
                          ₹{(newBill.roomRent || newBill.extraCharges || newBill.miscellaneous) ? calculateTotalAmount(newBill).finalTotal : '0.00'}
                        </span>
                      </div>
                    </div>
                    
                    {/* Footer */}
                    <div className="text-center mt-6 pt-4 border-t">
                      <p className="text-sm text-gray-600 italic">Thank you for staying with us!</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bill Details Modal */}
      {isModalOpen && selectedBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            {/* Header with Close Button on Top Right */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Bill Details</h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="flex flex-row">
              {/* Left Side - Bill Details */}
              <div className="flex-1 p-6 border-r border-gray-200 min-w-0">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Bill Information</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Bill Number</p>
                    <p className="text-lg font-medium text-gray-900">#{selectedBill.billNumber || 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Guest Name</p>
                    <p className="text-lg font-medium text-gray-900">{selectedBill.guestName}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Total Amount</p>
                    <p className="text-2xl font-bold text-green-600">₹{selectedBill.totalAmount}</p>
                  </div>
                  
                  {selectedBill.roomNumber && (
                    <div>
                      <p className="text-sm text-gray-500">Room Number</p>
                      <p className="text-lg font-medium text-gray-900">{selectedBill.roomNumber}</p>
                    </div>
                  )}
                  
                  {selectedBill.arrivalDate && (
                    <div>
                      <p className="text-sm text-gray-500">Arrival Date</p>
                      <p className="text-lg font-medium text-gray-900">
                        {new Date(selectedBill.arrivalDate).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  
                  {selectedBill.departureDate && (
                    <div>
                      <p className="text-sm text-gray-500">Departure Date</p>
                      <p className="text-lg font-medium text-gray-900">
                        {new Date(selectedBill.departureDate).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <span className={`inline-block px-3 py-1 text-sm rounded-full ${
                      selectedBill.status === 'paid' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedBill.status || 'pending'}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Right Side - Bill Preview */}
              <div className="flex-1 p-6 bg-gray-50">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Bill Preview</h3>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  {/* Hotel Header */}
                  <div className="text-center border-b-2 border-gray-800 pb-4 mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">{hotel?.name || 'Hotel Name'}</h1>
                    <p className="text-sm text-gray-600 mt-1">{hotel?.address || 'Hotel Address'}</p>
                    <p className="text-sm text-gray-600">Phone: {hotel?.phone || 'N/A'}</p>
                    {hotel?.gstNumber && <p className="text-sm text-gray-600">GST: {hotel.gstNumber}</p>}
                  </div>
                  
                  {/* Bill Info */}
                  <div className="flex justify-between mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Bill Number:</p>
                      <p className="font-medium">#{selectedBill.billNumber || 'N/A'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Date:</p>
                      <p className="font-medium">{formatDate(new Date())}</p>
                    </div>
                  </div>
                  
                  {/* Customer Info */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">Guest Details:</p>
                    <p className="font-medium">{selectedBill.guestName}</p>
                    {selectedBill.roomNumber && <p className="text-sm">Room: {selectedBill.roomNumber}</p>}
                    {selectedBill.arrivalDate && <p className="text-sm">Arrival: {formatDate(selectedBill.arrivalDate)}</p>}
                    {selectedBill.departureDate && <p className="text-sm">Departure: {formatDate(selectedBill.departureDate)}</p>}
                  </div>
                  
                  {/* Bill Items Table */}
                  <table className="w-full border-collapse mb-4">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Description</th>
                        <th className="text-right py-2">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="py-2">Room Charges</td>
                        <td className="text-right">₹{selectedBill.totalAmount}</td>
                      </tr>
                    </tbody>
                  </table>
                  
                  {/* Total */}
                  <div className="border-t-2 border-gray-800 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold">Total Amount:</span>
                      <span className="text-xl font-bold text-green-600">₹{selectedBill.totalAmount}</span>
                    </div>
                  </div>
                  
                  {/* Footer */}
                  <div className="text-center mt-6 pt-4 border-t">
                    <p className="text-sm text-gray-600 italic">Thank you for staying with us!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HotelDashboard;
