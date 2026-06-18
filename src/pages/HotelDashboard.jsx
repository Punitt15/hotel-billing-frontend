import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import { setHotelData, setBillsData, setFilters, clearDashboard } from "../redux/slices/dashboardSlice";

const HotelDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    hotel,
    userRole,
    bills,
    currentPage,
    totalPages,
    totalBills,
    billsPerPage,
    arrivalDateFilter
  } = useSelector((state) => state.dashboard);

  const [toast, setToast] = useState({ message: '', type: '', visible: false });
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
    totalAmount: "",
    companyName: "",
    companyGstNumber: "",
    thirdParty: "",
    mealPlan: "",
    paymentMethod: 1
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [isLoadingBills, setIsLoadingBills] = useState(false);
  const [isCreatingBill, setIsCreatingBill] = useState(false);

  // Custom 12-hour clock time states for Create Form
  const [arrivalDatePart, setArrivalDatePart] = useState("");
  const [arrivalHour, setArrivalHour] = useState("12");
  const [arrivalMinute, setArrivalMinute] = useState("00");
  const [arrivalAmPm, setArrivalAmPm] = useState("PM");

  const [departureDatePart, setDepartureDatePart] = useState("");
  const [departureHour, setDepartureHour] = useState("11");
  const [departureMinute, setDepartureMinute] = useState("00");
  const [departureAmPm, setDepartureAmPm] = useState("AM");

  // Custom 12-hour clock time states for Edit Form
  const [editArrivalDatePart, setEditArrivalDatePart] = useState("");
  const [editArrivalHour, setEditArrivalHour] = useState("12");
  const [editArrivalMinute, setEditArrivalMinute] = useState("00");
  const [editArrivalAmPm, setEditArrivalAmPm] = useState("PM");

  const [editDepartureDatePart, setEditDepartureDatePart] = useState("");
  const [editDepartureHour, setEditDepartureHour] = useState("11");
  const [editDepartureMinute, setEditDepartureMinute] = useState("00");
  const [editDepartureAmPm, setEditDepartureAmPm] = useState("AM");

  const showToast = (message, type = 'success') => {
    setToast({ message, type, visible: true });
    setTimeout(() => {
      setToast({ message: '', type: '', visible: false });
    }, 3000);
  };

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    const timeStr = `${String(formattedHours).padStart(2, '0')}:${minutes} ${ampm}`;
    return `${day}/${month}/${year} ${timeStr}`;
  };

  const toLocalDatetimeString = (dateInput) => {
    if (!dateInput) return '';
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const getPaymentMethodName = (methodNum) => {
    const methods = {
      1: 'Cash',
      2: 'Card',
      3: 'UPI',
      4: 'Bank Transfer',
      5: 'Other'
    };
    return methods[methodNum] || 'Cash';
  };

  const combineDateTime = (datePart, hour, minute, ampm) => {
    if (!datePart) return "";
    let h = parseInt(hour);
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    const hourStr = String(h).padStart(2, '0');
    const minuteStr = String(minute).padStart(2, '0');
    return `${datePart}T${hourStr}:${minuteStr}:00`;
  };

  const parseDateTime = (dateInput) => {
    if (!dateInput) {
      return { datePart: "", hour: "12", minute: "00", ampm: "PM" };
    }
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) {
      return { datePart: "", hour: "12", minute: "00", ampm: "PM" };
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const datePart = `${year}-${month}-${day}`;

    let h = d.getHours();
    const minute = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? "PM" : "AM";
    let hour = h % 12;
    if (hour === 0) hour = 12;
    const hourStr = String(hour);

    return { datePart, hour: hourStr, minute, ampm };
  };

  const fetchHotelDetails = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        console.error("No token found, redirecting to login");
        navigate("/login");
        return;
      }

      try {
        const res = await api.get("/hotel/details");
        dispatch(setHotelData(res.data.data));
        localStorage.setItem("hotelName", res.data.data.name);
      } catch (apiErr) {
        console.error("Failed to fetch hotel details from API:", apiErr);
        if (apiErr.response?.status === 401) {
          localStorage.removeItem("token");
          sessionStorage.removeItem("cachedHotelDetails");
          dispatch(clearDashboard());
          navigate("/login");
        } else if (!hotel) {
          dispatch(setHotelData({ name: "Hotel" }));
        }
      }
    } catch (err) {
      console.error("Failed to fetch hotel details:", err);
      if (!hotel) {
        dispatch(setHotelData({ name: "Hotel" }));
      }
    }
  };

  const fetchBills = async (page = 1, arrivalDate = arrivalDateFilter) => {
    setIsLoadingBills(true);
    try {
      const url = `/bills?page=${page}&limit=${billsPerPage}${arrivalDate ? `&arrivalDate=${arrivalDate}` : ''}`;
      const res = await api.get(url);

      let fetchedBills = [];
      let newTotalPages = 1;
      let newCurrentPage = page;
      let newTotalBills = 0;

      if (res.data && res.data.bills && Array.isArray(res.data.bills)) {
        fetchedBills = res.data.bills;
        newTotalPages = res.data.pagination?.totalPages || 1;
        newCurrentPage = res.data.pagination?.currentPage || page;
        newTotalBills = res.data.pagination?.totalBills || res.data.bills.length;
      } else if (Array.isArray(res.data)) {
        fetchedBills = res.data;
        newTotalPages = 1;
        newCurrentPage = page;
        newTotalBills = res.data.length;
      }

      dispatch(setBillsData({
        bills: fetchedBills,
        pagination: {
          totalPages: newTotalPages,
          currentPage: newCurrentPage,
          totalBills: newTotalBills
        }
      }));
    } catch (err) {
      console.error("Failed to fetch bills:", err);
      dispatch(setBillsData({
        bills: [],
        pagination: { totalPages: 1, currentPage: page, totalBills: 0 }
      }));
    } finally {
      setIsLoadingBills(false);
    }
  };

  const calculateTotalAmount = (bill) => {
    const roomRent = parseFloat(bill.roomRent) || 0;
    const extraCharges = parseFloat(bill.extraCharges) || 0;
    const miscellaneous = parseFloat(bill.miscellaneous) || 0;
    const discount = parseFloat(bill.discount) || 0;
    const advance = parseFloat(bill.advance) || 0;

    // Exclude miscellaneous from taxable amount (restaurant charges already include tax)
    const taxableSubtotal = roomRent + extraCharges;
    const subtotal = roomRent + extraCharges + miscellaneous;
    const cgstAmount = taxableSubtotal * (parseFloat(bill.cgst) / 100);
    const sgstAmount = taxableSubtotal * (parseFloat(bill.sgst) / 100);
    const totalWithTax = taxableSubtotal + cgstAmount + sgstAmount + miscellaneous;
    const finalTotal = totalWithTax - discount - advance;

    return {
      subtotal: subtotal.toFixed(2),
      cgstAmount: cgstAmount.toFixed(2),
      sgstAmount: sgstAmount.toFixed(2),
      totalWithTax: totalWithTax.toFixed(2),
      finalTotal: finalTotal.toFixed(2)
    };
  };

  // ─── Shared bill breakdown HTML builder (used in print window) ───────────────
  const buildBillTableHTML = (bill) => {
    const roomRent = parseFloat(bill.roomRent) || 0;
    const extraCharges = parseFloat(bill.extraCharges) || 0;
    const miscellaneous = parseFloat(bill.miscellaneous) || 0;
    const cgst = parseFloat(bill.cgst) || 0;
    const sgst = parseFloat(bill.sgst) || 0;
    const discount = parseFloat(bill.discount) || 0;
    const advance = parseFloat(bill.advance) || 0;

    // Exclude miscellaneous from taxable amount (restaurant charges already include tax)
    const taxableSubtotal = roomRent + extraCharges;
    const subtotal = roomRent + extraCharges + miscellaneous;
    const cgstAmount = taxableSubtotal * (cgst / 100);
    const sgstAmount = taxableSubtotal * (sgst / 100);
    const totalWithTax = taxableSubtotal + cgstAmount + sgstAmount + miscellaneous;
    const finalTotal = totalWithTax - discount - advance;

    const fmt = (n) => `₹${n.toFixed(2)}`;

    let rows = `
      <tr><td>Room Charges</td><td>${fmt(roomRent)}</td></tr>
    `;

    if (extraCharges > 0) {
      rows += `<tr><td>Extra Charges</td><td>${fmt(extraCharges)}</td></tr>`;
    }
    if (miscellaneous > 0) {
      rows += `<tr><td>Restaurant Amount</td><td>${fmt(miscellaneous)}</td></tr>`;
    }

    rows += `
      <tr class="row-subtotal"><td><strong>Subtotal</strong></td><td><strong>${fmt(subtotal)}</strong></td></tr>
      <tr class="row-tax"><td>CGST (${cgst}%)</td><td>${fmt(cgstAmount)}</td></tr>
      <tr class="row-tax"><td>SGST (${sgst}%)</td><td>${fmt(sgstAmount)}</td></tr>
      <tr class="row-total-tax"><td><strong>Total (with Tax)</strong></td><td><strong>${fmt(totalWithTax)}</strong></td></tr>
    `;

    if (discount > 0) {
      rows += `<tr class="row-deduction"><td>Discount</td><td>-${fmt(discount)}</td></tr>`;
    }
    if (advance > 0) {
      rows += `<tr class="row-deduction"><td>Advance Paid</td><td>-${fmt(advance)}</td></tr>`;
    }

    return { rows, finalTotal: fmt(finalTotal) };
  };

  const createBill = async () => {
    if (!newBill.guestName || !newBill.roomRent || !newBill.roomNo || !newBill.arrivalDate || !newBill.departureDate) {
      showToast("Please fill in all required fields", 'error');
      return;
    }

    setIsCreatingBill(true);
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

    try {
      await api.post("/bills", billToSubmit);
      showToast("Bill created successfully!", 'success');
      fetchBills(currentPage);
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
        totalAmount: "",
        companyName: "",
        companyGstNumber: "",
        thirdParty: "",
        mealPlan: "",
        paymentMethod: 1
      });
      setArrivalDatePart("");
      setArrivalHour("12");
      setArrivalMinute("00");
      setArrivalAmPm("PM");
      setDepartureDatePart("");
      setDepartureHour("11");
      setDepartureMinute("00");
      setDepartureAmPm("AM");
      setShowCreateForm(false);
    } catch (error) {
      console.error("Error creating bill:", error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || "Failed to create bill. Please try again.";
      showToast(errorMessage, 'error');
    } finally {
      setIsCreatingBill(false);
    }
  };

  const deleteBill = async (billId) => {
    if (window.confirm("Are you sure you want to delete this bill?")) {
      await api.delete(`/bills/${billId}`);
      fetchBills(currentPage);
    }
  };



  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("hotelName");
    sessionStorage.removeItem("cachedHotelDetails");
    dispatch(clearDashboard());
    navigate("/login");
  };

  // ─── Modern full-page previewBill ────────────────────────────────────────────
  const previewBill = (bill) => {
    const { rows, finalTotal } = buildBillTableHTML(bill);
    const logoUrl = `/${hotel?.username || 'estay'}.png`;

    const stayDays = (bill.arrivalDate && bill.departureDate)
      ? Math.max(1, Math.round((new Date(bill.departureDate) - new Date(bill.arrivalDate)) / (1000 * 60 * 60 * 24)))
      : null;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title></title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

            * { box-sizing: border-box; margin: 0; padding: 0; }

            @page {
              size: A4;
              margin: 0;
            }

            body {
              font-family: 'Inter', Arial, sans-serif;
              background: #fff;
              color: #1a1a2e;
              width: 210mm;
              min-height: 297mm;
              margin: 0 auto;
              display: flex;
              flex-direction: column;
            }

            /* ── TOP BANNER ── */
            .banner {
              padding: 36px 48px 30px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .banner-left { display: flex; align-items: center; gap: 18px; }
            .logo-circle {
              width: 72px; height: 72px; border-radius: 50%;
              background: rgba(255,255,255,0.15);
              border: 2px solid rgba(255,255,255,0.3);
              display: flex; align-items: center; justify-content: center;
              overflow: hidden; flex-shrink: 0;
            }
            .logo-circle img { width: 100%; height: 100%; object-fit: contain; }
            .logo-initials {
              font-size: 26px; font-weight: 700; color: #fff; letter-spacing: 1px;
            }
            .hotel-name { font-size: 26px; font-weight: 700; letter-spacing: 0.5px; }
            .hotel-sub  { font-size: 12px; color: rgba(56, 56, 56, 0.7); margin-top: 4px; line-height: 1.6; }
            .banner-right { text-align: right; }
            .invoice-label {
              font-size: 11px; font-weight: 600; letter-spacing: 3px;
              color: rgba(255,255,255,0.5); text-transform: uppercase; margin-bottom: 6px;
            }
            .invoice-number { font-size: 32px; font-weight: 800; color: #000; }
            .invoice-date   { font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 4px; }

            /* ── GOLD ACCENT BAR ── */
            .accent-bar {
              height: 3px;
              background: #000;
            }

            /* ── BODY CONTENT ── */
            .content { padding: 36px 48px; flex: 1; display: flex; flex-direction: column; gap: 28px; }

            /* ── INFO CARDS ROW ── */
            .info-row { display: flex; gap: 16px; }
            .info-card {
              flex: 1; background: #fff; border: 1.5pt solid #000;
              border-radius: 10px; padding: 18px 20px;
            }
            .info-card-label {
              font-size: 10px; font-weight: 600; letter-spacing: 2px;
              text-transform: uppercase; color: #333333; margin-bottom: 10px;
            }
            .info-card-value { font-size: 15px; font-weight: 600; color: #000000; line-height: 1.5; }
            .info-card-sub   { font-size: 12px; color: #333333; margin-top: 3px; }
            .stay-badge {
              display: inline-block; background: #e2b96f; color: #1a1a2e;
              font-size: 11px; font-weight: 700; padding: 3px 10px;
              border-radius: 20px; margin-top: 6px;
            }

            /* ── CHARGES TABLE ── */
            .section-title {
              font-size: 11px; font-weight: 700; letter-spacing: 2px;
              text-transform: uppercase; color: #333333; margin-bottom: 12px;
            }
            table {
              width: 100%; border-collapse: collapse; font-size: 13.5px;
            }
            thead th {
              padding: 12px 16px; font-weight: 600;
              font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;
            }
            thead th:last-child { text-align: right; }
            tbody tr { border-bottom: 1px solid #f0f0f8; }
            tbody tr:nth-child(even) { background: #fafafa; }
            tbody td { padding: 12px 16px; color: #374151; }
            tbody td:last-child { text-align: right; font-weight: 500; }

            tr.row-subtotal td {
              background: #e8e8e8; font-weight: 700;
              color: #000000; border-top: 2px solid #333333;
            }
            tr.row-tax td   { color: #333333; font-size: 13px; }
            tr.row-total-tax td {
              background: #d8d8d8; font-weight: 700; color: #000000;
            }
            tr.row-deduction td {
              color: #000 !important; /* Force black */
              font-weight: 700;
              font-style: italic;
            }

            /* ── BALANCE DUE ── */
            .balance-section {
              border: 2pt solid #000;
              background: #fff;
              color: #000; padding: 22px 28px;
              display: flex; justify-content: space-between; align-items: center;
            }
            .balance-label { font-size: 13px; font-weight: 500; }
            .balance-amount {
              font-size: 28px; font-weight: 800; color: #000;
            }

          /* ── FOOTER ── */
          .footer {
            background: transparent; border-top: 1px solid #1a1a2e; padding: 20px 48px; display: flex; justify-content: space-between; align-items: center;
          }
          .footer-msg { font-size: 13px; font-style: italic; color: #1a1a2e; }
          .footer-brand { font-size: 11px; color: #1a1a2e; text-align: right; }
          .footer-brand strong { display: block; color: #000000; }

          @media print {
            body { width: 210mm; min-height: 297mm; }
            @page { margin: 0; }
          }
        </style>
      </head>
      <body>

          <!-- BANNER -->
          <div class="banner">
            <div class="banner-left">
              <div class="logo-circle">
                ${logoUrl
        ? `<img src="${logoUrl}" alt="logo" onError="this.style.display='none';"/>`
        : `<span class="logo-initials">${(hotel?.name || 'H').charAt(0).toUpperCase()}</span>`
      }
              </div>
              <div>
                <div class="hotel-name">${hotel?.name || 'Hotel'}</div>
                <div class="hotel-sub">
                  ${hotel?.address || ''}
                  ${hotel?.phone ? `<br/>📞 ${hotel.phone}${hotel?.secondaryPhone ? ' &nbsp;|&nbsp; ' + hotel.secondaryPhone : ''}` : ''}
                  ${hotel?.gstNumber ? `<br/>GST: ${hotel.gstNumber}` : ''}
                </div>
              </div>
            </div>
            <div class="banner-right">
              <div class="invoice-label">Tax Invoice</div>
              <div class="invoice-number">#${bill.billNumber || 'N/A'}</div>
              <div class="invoice-date">${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>

          <!-- GOLD BAR -->
          <div class="accent-bar"></div>

          <!-- CONTENT -->
          <div class="content">

            <!-- INFO CARDS -->
            <div class="info-row">
              <div class="info-card">
                <div class="info-card-label">Guest</div>
                <div class="info-card-value">${bill.guestName}</div>
                ${bill.companyName ? `<div class="info-card-sub">Company: <strong>${bill.companyName}</strong></div>` : ''}
                ${bill.companyGstNumber ? `<div class="info-card-sub">Company GST: <strong>${bill.companyGstNumber}</strong></div>` : ''}
                ${(bill.roomNo || bill.roomNumber) ? `<div class="info-card-sub">Room No: <strong>${bill.roomNo || bill.roomNumber}</strong></div>` : ''}
                ${bill.thirdParty ? `<div class="info-card-sub">Booking: <strong>${bill.thirdParty}</strong></div>` : ''}
                ${bill.mealPlan ? `<div class="info-card-sub">Meal Plan: <strong>${bill.mealPlan}</strong></div>` : ''}
                ${bill.paymentMethod ? `<div class="info-card-sub">Payment Method: <strong>${getPaymentMethodName(bill.paymentMethod)}</strong></div>` : ''}
              </div>

              <div class="info-card">
                <div class="info-card-label">Check-In / Check-Out</div>
                <div class="info-card-value">${bill.arrivalDate ? formatDate(bill.arrivalDate) : '—'}</div>
                ${bill.departureDate ? `<div class="info-card-sub">Check-Out: <strong>${formatDate(bill.departureDate)}</strong></div>` : ''}
                ${stayDays ? `<div class="stay-badge">${stayDays} Night${stayDays > 1 ? 's' : ''}</div>` : ''}
              </div>

              <div class="info-card">
                <div class="info-card-label">Bill Details</div>
                <div class="info-card-value">Invoice #${bill.billNumber || 'N/A'}</div>
                <div class="info-card-sub">Date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
              </div>
            </div>

            <!-- CHARGES TABLE -->
            <div>
              <div class="section-title">Charge Breakdown</div>
              <table>
                <thead>
                  <tr>
                    <th style="width:65%;text-align:left">Description</th>
                    <th>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows}
                </tbody>
              </table>
            </div>

            <!-- BALANCE DUE -->
            <div class="balance-section">
              <div class="balance-label">
                Amount Payable
                <span>Balance Due</span>
              </div>
              <div class="balance-amount">${finalTotal}</div>
            </div>

          </div>

          <!-- FOOTER -->
          <div class="footer">
            <div class="footer-msg">🙏 Thank you for choosing ${hotel?.name || 'us'}. We look forward to welcoming you again!</div>
            <div class="footer-brand">
              <strong>${hotel?.name || ''}</strong>
              ${hotel?.gstNumber ? `GST: ${hotel.gstNumber}` : ''}
            </div>
          </div>

        </body>
      </html>
    `);
    printWindow.document.close();
    // Trigger print dialog only once when content is loaded
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        // Optional: close window after printing
        printWindow.onafterprint = function () {
          printWindow.close();
        };
      }, 500);
    };
  };

  const openEditBill = (bill) => {
    setEditingBill({ ...bill });
    const arr = parseDateTime(bill.arrivalDate);
    setEditArrivalDatePart(arr.datePart);
    setEditArrivalHour(arr.hour);
    setEditArrivalMinute(arr.minute);
    setEditArrivalAmPm(arr.ampm);

    const dep = parseDateTime(bill.departureDate);
    setEditDepartureDatePart(dep.datePart);
    setEditDepartureHour(dep.hour);
    setEditDepartureMinute(dep.minute);
    setEditDepartureAmPm(dep.ampm);
    setIsEditModalOpen(true);
  };

  const saveEditBill = async () => {
    if (!editingBill.guestName || !editingBill.roomRent || !editingBill.billNumber) {
      alert("Please fill in all required fields (Guest Name, Room Rent, and Invoice Number)");
      return;
    }
    const calculated = calculateTotalAmount(editingBill);
    const billToUpdate = {
      ...editingBill,
      billNumber: parseInt(editingBill.billNumber) || 0,
      roomRent: parseFloat(editingBill.roomRent) || 0,
      extraCharges: parseFloat(editingBill.extraCharges) || 0,
      miscellaneous: parseFloat(editingBill.miscellaneous) || 0,
      cgst: parseFloat(editingBill.cgst) || 2.5,
      sgst: parseFloat(editingBill.sgst) || 2.5,
      discount: parseFloat(editingBill.discount) || 0,
      advance: parseFloat(editingBill.advance) || 0,
      totalAmount: parseFloat(calculated.finalTotal)
    };
    await api.put(`/bills/${editingBill._id}`, billToUpdate);
    setIsEditModalOpen(false);
    setEditingBill(null);
    fetchBills(currentPage);
    fetchHotelDetails();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedBill(null);
  };

  const handlePageChange = (page) => {
    dispatch(setFilters({ currentPage: page }));
    fetchBills(page);
  };

  useEffect(() => {
    fetchHotelDetails();
    fetchBills(1);
  }, []);

  // ─── Reusable Bill Breakdown Table (JSX) ─────────────────────────────────────
  const BillBreakdownTable = ({ bill }) => {
    const roomRent = parseFloat(bill.roomRent) || 0;
    const extraCharges = parseFloat(bill.extraCharges) || 0;
    const miscellaneous = parseFloat(bill.miscellaneous) || 0;
    const cgst = parseFloat(bill.cgst) || 0;
    const sgst = parseFloat(bill.sgst) || 0;
    const discount = parseFloat(bill.discount) || 0;
    const advance = parseFloat(bill.advance) || 0;

    // Exclude miscellaneous from taxable amount (restaurant charges already include tax)
    const taxableSubtotal = roomRent + extraCharges;
    const subtotal = roomRent + extraCharges + miscellaneous;
    const cgstAmount = taxableSubtotal * (cgst / 100);
    const sgstAmount = taxableSubtotal * (sgst / 100);
    const totalWithTax = taxableSubtotal + cgstAmount + sgstAmount + miscellaneous;
    const finalTotal = totalWithTax - discount - advance;

    const fmt = (n) => `₹${n.toFixed(2)}`;

    return (
      <table className="w-full border-collapse mb-4 text-sm">
        <thead>
          <tr className="border-b">
            <th className="text-left py-2">Description</th>
            <th className="text-right py-2">Amount</th>
          </tr>
        </thead>
        <tbody>
          {/* Room Rent */}
          <tr className="border-b">
            <td className="py-2">Room Charges</td>
            <td className="text-right">{fmt(roomRent)}</td>
          </tr>

          {/* Extra Charges */}
          {extraCharges > 0 && (
            <tr className="border-b">
              <td className="py-2">Extra Charges</td>
              <td className="text-right">{fmt(extraCharges)}</td>
            </tr>
          )}

          {/* Restaurant Amount */}
          {miscellaneous > 0 && (
            <tr className="border-b">
              <td className="py-2">Restaurant Amount</td>
              <td className="text-right">{fmt(miscellaneous)}</td>
            </tr>
          )}

          {/* Subtotal */}
          <tr className="border-b bg-gray-50">
            <td className="py-2 font-semibold">Subtotal</td>
            <td className="text-right font-semibold">{fmt(subtotal)}</td>
          </tr>

          {/* CGST */}
          <tr className="border-b">
            <td className="py-2">CGST ({cgst}%)</td>
            <td className="text-right">{fmt(cgstAmount)}</td>
          </tr>

          {/* SGST */}
          <tr className="border-b">
            <td className="py-2">SGST ({sgst}%)</td>
            <td className="text-right">{fmt(sgstAmount)}</td>
          </tr>

          {/* Total with Tax */}
          <tr className="border-b bg-gray-50">
            <td className="py-2 font-semibold">Total (with Tax)</td>
            <td className="text-right font-semibold">{fmt(totalWithTax)}</td>
          </tr>

          {/* Discount */}
          {discount > 0 && (
            <tr className="border-b">
              <td className="py-2 text-red-600">Discount</td>
              <td className="text-right text-red-600">-{fmt(discount)}</td>
            </tr>
          )}

          {/* Advance */}
          {advance > 0 && (
            <tr className="border-b">
              <td className="py-2 text-red-600">Advance Paid</td>
              <td className="text-right text-red-600">-{fmt(advance)}</td>
            </tr>
          )}
        </tbody>

        {/* Final Total */}
        <tfoot>
          <tr className="border-t-2 border-gray-800">
            <td className="py-3 text-lg font-bold">Balance Due</td>
            <td className="text-right text-xl font-bold text-green-600">{fmt(finalTotal)}</td>
          </tr>
        </tfoot>
      </table>
    );
  };

  // ─── Modern Bill Preview (JSX inline — mirrors print/view design) ────────────
  const ModernBillPreview = ({ bill, hotel, billNumber }) => {
    const roomRent = parseFloat(bill.roomRent) || 0;
    const extraCharges = parseFloat(bill.extraCharges) || 0;
    const miscellaneous = parseFloat(bill.miscellaneous) || 0;
    const cgst = parseFloat(bill.cgst) || 0;
    const sgst = parseFloat(bill.sgst) || 0;
    const discount = parseFloat(bill.discount) || 0;
    const advance = parseFloat(bill.advance) || 0;
    // Exclude miscellaneous from taxable amount (restaurant charges already include tax)
    const taxableSubtotal = roomRent + extraCharges;
    const subtotal = roomRent + extraCharges + miscellaneous;
    const cgstAmount = taxableSubtotal * (cgst / 100);
    const sgstAmount = taxableSubtotal * (sgst / 100);
    const totalWithTax = taxableSubtotal + cgstAmount + sgstAmount + miscellaneous;
    const finalTotal = totalWithTax - discount - advance;
    const fmt = (n) => `₹${n.toFixed(2)}`;
    const logoUrl = `/${hotel?.username || 'estay'}.png`;

    const stayDays = (bill.arrivalDate && bill.departureDate)
      ? Math.max(1, Math.round((new Date(bill.departureDate) - new Date(bill.arrivalDate)) / (1000 * 60 * 60 * 24)))
      : null;

    const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    return (
      <div style={{ padding: '16px' }}>
        <div style={{
          borderRadius: '14px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.10)', overflow: 'hidden',
          fontFamily: 'Inter, Arial, sans-serif', fontSize: '13px', color: '#1a1a2e'
        }}>

          {/* ── BANNER ── */}
          <div style={{
            padding: '22px 28px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {/* Logo */}
              <div style={{
                width: '52px', height: '52px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', flexShrink: 0
              }}>
                {logoUrl
                  ? <img src={logoUrl} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => e.target.style.display = 'none'} />
                  : <span style={{ fontSize: '20px', fontWeight: 700 }}>
                    {(hotel?.name || 'H').charAt(0).toUpperCase()}
                  </span>
                }
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: 700 }}>{hotel?.name || 'Hotel Name'}</div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '3px', lineHeight: 1.6 }}>
                  {hotel?.address && <div>{hotel.address}</div>}
                  {hotel?.phone && <div>📞 {hotel.phone}{hotel?.secondaryPhone ? ` | ${hotel.secondaryPhone}` : ''}</div>}
                  {hotel?.gstNumber && <div>GST: {hotel.gstNumber}</div>}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '2px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', marginBottom: '4px' }}>Tax Invoice</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#e2b96f' }}>#{billNumber || bill.billNumber || 'NEW'}</div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', marginTop: '3px' }}>{todayStr}</div>
            </div>
          </div>

          {/* ── GOLD BAR ── */}
          <div style={{ height: '4px', background: 'linear-gradient(90deg, #e2b96f, #f5d58e, #e2b96f)' }} />

          {/* ── CONTENT ── */}
          <div style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>

            {/* Info Cards */}
            <div style={{ display: 'flex', gap: '10px' }}>
              {/* Guest Card */}
              <div style={{ flex: 1, background: '#f8f9ff', border: '1px solid #e8eaf6', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase', color: '#8892b0', marginBottom: '6px' }}>Guest</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>{bill.guestName || <span style={{ color: '#aaa' }}>Guest Name</span>}</div>
                {bill.companyName && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Company: <strong>{bill.companyName}</strong></div>}
                {bill.companyGstNumber && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Company GST: <strong>{bill.companyGstNumber}</strong></div>}
                {(bill.roomNo || bill.roomNumber) && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Room: <strong>{bill.roomNo || bill.roomNumber}</strong></div>}
                {bill.thirdParty && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Booking: <strong>{bill.thirdParty}</strong></div>}
                {bill.mealPlan && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Meal Plan: <strong>{bill.mealPlan}</strong></div>}
                {bill.paymentMethod && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Payment Method: <strong>{getPaymentMethodName(bill.paymentMethod)}</strong></div>}
              </div>

              {/* Stay Card */}
              <div style={{ flex: 1, background: '#f8f9ff', border: '1px solid #e8eaf6', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase', color: '#8892b0', marginBottom: '6px' }}>Check-In / Check-Out</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  {bill.arrivalDate ? formatDate(bill.arrivalDate) : '—'}
                </div>
                {bill.departureDate && (
                  <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                    Check-Out: <strong>{formatDate(bill.departureDate)}</strong>
                  </div>
                )}
                {stayDays && (
                  <div style={{ display: 'inline-block', background: '#e2b96f', color: '#1a1a2e', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px', marginTop: '5px' }}>
                    {stayDays} Night{stayDays > 1 ? 's' : ''}
                  </div>
                )}
              </div>

              {/* Bill Card */}
              <div style={{ flex: 1, background: '#f8f9ff', border: '1px solid #e8eaf6', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase', color: '#8892b0', marginBottom: '6px' }}>Bill Details</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>Invoice #{billNumber || bill.billNumber || 'NEW'}</div>
                <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Date: {todayStr}</div>
              </div>
            </div>

            {/* Charges Table */}
            <div>
              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: '#8892b0', marginBottom: '8px' }}>Charge Breakdown</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '9px 12px', textAlign: 'left', fontSize: '10px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600, width: '65%' }}>Description</th>
                    <th style={{ padding: '9px 12px', textAlign: 'right', fontSize: '10px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #f0f0f8' }}>
                    <td style={{ padding: '9px 12px', color: '#374151' }}>Room Charges</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 500 }}>{fmt(roomRent)}</td>
                  </tr>
                  {extraCharges > 0 && (
                    <tr style={{ borderBottom: '1px solid #f0f0f8', background: '#fafafa' }}>
                      <td style={{ padding: '9px 12px', color: '#374151' }}>Extra Charges</td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 500 }}>{fmt(extraCharges)}</td>
                    </tr>
                  )}
                  {miscellaneous > 0 && (
                    <tr style={{ borderBottom: '1px solid #f0f0f8' }}>
                      <td style={{ padding: '9px 12px', color: '#374151' }}>Restaurant Amount</td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 500 }}>{fmt(miscellaneous)}</td>
                    </tr>
                  )}
                  <tr style={{ borderBottom: '1px solid #e8eaf6', background: '#f0f2ff' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 700, color: '#1a1a2e', borderTop: '2px solid #e8eaf6' }}>Subtotal</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, color: '#1a1a2e', borderTop: '2px solid #e8eaf6' }}>{fmt(subtotal)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f0f0f8' }}>
                    <td style={{ padding: '9px 12px', color: '#4b5563' }}>CGST ({cgst}%)</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: '#4b5563' }}>{fmt(cgstAmount)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f0f0f8', background: '#fafafa' }}>
                    <td style={{ padding: '9px 12px', color: '#4b5563' }}>SGST ({sgst}%)</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: '#4b5563' }}>{fmt(sgstAmount)}</td>
                  </tr>
                  <tr style={{ background: '#e8eaf6' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 700, color: '#1a1a2e' }}>Total (with Tax)</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, color: '#1a1a2e' }}>{fmt(totalWithTax)}</td>
                  </tr>
                  {discount > 0 && (
                    <tr style={{ borderBottom: '1px solid #f0f0f8' }}>
                      <td style={{ padding: '9px 12px', color: '#dc2626', fontStyle: 'italic' }}>Discount</td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', color: '#dc2626', fontStyle: 'italic' }}>-{fmt(discount)}</td>
                    </tr>
                  )}
                  {advance > 0 && (
                    <tr style={{ borderBottom: '1px solid #f0f0f8', background: '#fafafa' }}>
                      <td style={{ padding: '9px 12px', color: '#dc2626', fontStyle: 'italic' }}>Advance Paid</td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', color: '#dc2626', fontStyle: 'italic' }}>-{fmt(advance)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Balance Due */}
            <div style={{
              borderRadius: '10px', padding: '16px 20px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '11px' }}>Amount Payable</div>
                <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '2px' }}>Balance Due</div>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#e2b96f', letterSpacing: '-0.5px' }}>{fmt(finalTotal)}</div>
            </div>

          </div>

          {/* ── FOOTER ── */}
          <div style={{
            background: '#f8f9ff', borderTop: '1px solid #e8eaf6',
            padding: '14px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ fontSize: '12px', fontStyle: 'italic', color: '#6b7280' }}>
              🙏 Thank you for choosing {hotel?.name || 'us'}!
            </div>
            {hotel?.gstNumber && (
              <div style={{ fontSize: '10px', color: '#9ca3af', textAlign: 'right' }}>
                GST: {hotel.gstNumber}
              </div>
            )}
          </div>

        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center py-3 sm:py-0 sm:h-16 gap-3">
            <div className="flex items-center w-full sm:w-auto">
              <div className="flex items-center mr-3 sm:mr-4">
                <img
                  src={`/${hotel?.username || 'estay'}.png`}
                  alt="Hotel Logo"
                  className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg object-cover border-2 border-gray-200"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                  Hi {hotel?.name || 'Hotel'} Team,
                </h1>
                <h2 className="text-xs sm:text-sm text-gray-500">Welcome to your dashboard</h2>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full sm:w-auto bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors duration-200 font-medium flex items-center justify-center sm:justify-start"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden sm:inline">Logout</span>
              <span className="sm:hidden">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 rounded-lg p-2 sm:p-3 mr-3 sm:mr-4">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Total Bills</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{totalBills}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex items-center">
              <div className="bg-green-100 rounded-lg p-2 sm:p-3 mr-3 sm:mr-4">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Total Revenue</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">
                  ₹{(bills || []).reduce((sum, bill) => sum + (parseFloat(bill.totalAmount + bill.advance) || 0), 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bills List Section */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                <span className="truncate">Recent Bills</span>
              </h2>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
                <span className="text-xs sm:text-sm text-gray-500 order-first sm:order-none">
                  Page {currentPage} of {totalPages} ({totalBills} total bills)
                </span>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
                  <div className="flex items-center w-full sm:w-auto">
                    <label htmlFor="arrivalDateFilter" className="mr-2 text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">Filter:</label>
                    <input
                      id="arrivalDateFilter"
                      type="date"
                      value={arrivalDateFilter}
                      onChange={(e) => {
                        dispatch(setFilters({ arrivalDateFilter: e.target.value }));
                        fetchBills(1, e.target.value);
                      }}
                      className="border border-gray-300 rounded-md px-2 sm:px-3 py-1.5 text-xs sm:text-sm focus:ring-blue-500 focus:border-blue-500 outline-none w-full sm:w-auto"
                    />
                    {arrivalDateFilter && (
                      <button
                        onClick={() => {
                          dispatch(setFilters({ arrivalDateFilter: "" }));
                          fetchBills(1, "");
                        }}
                        className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
                        title="Clear Filter"
                      >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => setShowCreateForm(!showCreateForm)}
                    className="w-full sm:w-auto bg-green-600 text-white px-3 sm:px-4 py-2 rounded-md hover:bg-green-700 transition-colors duration-200 font-medium flex items-center justify-center"
                    style={{ backgroundColor: '#16a34a', color: 'white' }}
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    {showCreateForm ? 'Hide Form' : 'Create Bill'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {isLoadingBills && bills.length === 0 ? (
              <div className="flex justify-center items-center py-8 sm:py-12">
                <div className="flex flex-col items-center gap-4">
                  <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-gray-200 border-t-blue-600"></div>
                  <p className="text-sm sm:text-base text-gray-500 font-medium">Loading bills...</p>
                </div>
              </div>
            ) : bills.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <svg className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No bills found</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by generating your first bill.</p>
              </div>
            ) : (
              <>
                <div className={`space-y-3 sm:space-y-4 transition-opacity duration-200 ${isLoadingBills ? 'opacity-50 pointer-events-none cursor-wait' : ''}`}>
                  {bills.map((bill) => (
                    <div key={bill._id} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow duration-200">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-base sm:text-lg font-medium text-gray-900 truncate">Bill #{bill.billNumber || 'N/A'}</h3>
                          </div>

                          <div className="space-y-1">
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Guest:</span> {bill.guestName}
                            </p>
                            {bill?.roomNumber && (
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Room:</span> {bill.roomNumber}
                              </p>
                            )}
                            <p className="text-base sm:text-lg font-bold text-green-600">
                              ₹{bill?.totalAmount + bill?.advance}
                            </p>
                            {bill.arrivalDate && (
                              <p className="text-xs sm:text-sm text-gray-500">
                                <span className="font-medium">Arrival:</span> {formatDate(bill.arrivalDate)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-row sm:flex-col gap-2 ml-0 sm:ml-4">
                          <button
                            onClick={() => previewBill(bill)}
                            className="bg-purple-600 text-white py-1.5 px-3 rounded text-xs sm:text-sm hover:bg-purple-700 transition-colors duration-200 flex items-center gap-1 whitespace-nowrap"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            <span className="hidden sm:inline">Print</span>
                          </button>
                          {userRole === 'admin' && (
                            <button
                              onClick={() => openEditBill(bill)}
                              className="bg-amber-500 text-white py-1.5 px-3 rounded text-xs sm:text-sm hover:bg-amber-600 transition-colors duration-200 flex items-center gap-1 whitespace-nowrap"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                          )}
                          {userRole === 'admin' && (
                            <button
                              onClick={() => deleteBill(bill._id)}
                              className="bg-red-600 text-white py-1.5 px-3 rounded text-xs sm:text-sm hover:bg-red-700 transition-colors duration-200 flex items-center gap-1 whitespace-nowrap"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                          )}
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
                          className={`px-3 py-1 rounded border text-sm ${currentPage === index + 1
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
              <div className="sticky top-0 bg-white border-b border-gray-200 p-4 sm:p-6 z-10">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Generate New Bill</h2>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row">
                {/* Left Side - Form */}
                <div className="flex-1 p-4 sm:p-6 sm:border-r sm:border-gray-200 min-w-0">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Bill Details</h3>
                  <div className="space-y-3 sm:space-y-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Guest Name *</label>
                      <input
                        type="text"
                        placeholder="Enter guest name"
                        value={newBill.guestName}
                        onChange={(e) => setNewBill({ ...newBill, guestName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Company/Organization Name </label>
                      <input
                        type="text"
                        placeholder="Enter company/organization name"
                        value={newBill.companyName}
                        onChange={(e) => setNewBill({ ...newBill, companyName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Company GST Number </label>
                      <input
                        type="text"
                        placeholder="Enter company GST number"
                        value={newBill.companyGstNumber || ''}
                        onChange={(e) => setNewBill({ ...newBill, companyGstNumber: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Room Number *</label>
                      <input
                        type="text"
                        placeholder="Enter room number"
                        value={newBill.roomNo}
                        onChange={(e) => setNewBill({ ...newBill, roomNo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Arrival Date & Time *</label>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={arrivalDatePart}
                          onChange={(e) => {
                            const d = e.target.value;
                            setArrivalDatePart(d);
                            setNewBill(prev => ({ ...prev, arrivalDate: combineDateTime(d, arrivalHour, arrivalMinute, arrivalAmPm) }));
                          }}
                          className="flex-1 min-w-0 px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                        <select
                          value={arrivalHour}
                          onChange={(e) => {
                            const h = e.target.value;
                            setArrivalHour(h);
                            setNewBill(prev => ({ ...prev, arrivalDate: combineDateTime(arrivalDatePart, h, arrivalMinute, arrivalAmPm) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                        <span className="self-center font-bold">:</span>
                        <select
                          value={arrivalMinute}
                          onChange={(e) => {
                            const m = e.target.value;
                            setArrivalMinute(m);
                            setNewBill(prev => ({ ...prev, arrivalDate: combineDateTime(arrivalDatePart, arrivalHour, m, arrivalAmPm) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                        <select
                          value={arrivalAmPm}
                          onChange={(e) => {
                            const a = e.target.value;
                            setArrivalAmPm(a);
                            setNewBill(prev => ({ ...prev, arrivalDate: combineDateTime(arrivalDatePart, arrivalHour, arrivalMinute, a) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Departure Date & Time *</label>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={departureDatePart}
                          onChange={(e) => {
                            const d = e.target.value;
                            setDepartureDatePart(d);
                            setNewBill(prev => ({ ...prev, departureDate: combineDateTime(d, departureHour, departureMinute, departureAmPm) }));
                          }}
                          className="flex-1 min-w-0 px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                        <select
                          value={departureHour}
                          onChange={(e) => {
                            const h = e.target.value;
                            setDepartureHour(h);
                            setNewBill(prev => ({ ...prev, departureDate: combineDateTime(departureDatePart, h, departureMinute, departureAmPm) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                        <span className="self-center font-bold">:</span>
                        <select
                          value={departureMinute}
                          onChange={(e) => {
                            const m = e.target.value;
                            setDepartureMinute(m);
                            setNewBill(prev => ({ ...prev, departureDate: combineDateTime(departureDatePart, departureHour, m, departureAmPm) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                        <select
                          value={departureAmPm}
                          onChange={(e) => {
                            const a = e.target.value;
                            setDepartureAmPm(a);
                            setNewBill(prev => ({ ...prev, departureDate: combineDateTime(departureDatePart, departureHour, departureMinute, a) }));
                          }}
                          className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Third Party Booking (If any)</label>
                        <select
                          value={newBill.thirdParty}
                          onChange={(e) => setNewBill({ ...newBill, thirdParty: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value="">None / Direct</option>
                          <option value="MMT">MMT</option>
                          <option value="Goibibo">Goibibo</option>
                          <option value="Cleartrip">Cleartrip</option>
                          <option value="Agoda">Agoda</option>
                          <option value="Others">Others</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Meal Plan</label>
                        <select
                          value={newBill.mealPlan}
                          onChange={(e) => setNewBill({ ...newBill, mealPlan: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value="">None</option>
                          <option value="MAP">MAP (Modified American Plan)</option>
                          <option value="CP">CP (Continental Plan)</option>
                          <option value="AP">AP (American Plan)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Room Rent *</label>
                      <input
                        type="text"
                        placeholder="Enter room rent"
                        value={newBill.roomRent}
                        onChange={(e) => setNewBill({ ...newBill, roomRent: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Extra Charges </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.extraCharges}
                          onChange={(e) => setNewBill({ ...newBill, extraCharges: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Restaurant Amount</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.miscellaneous}
                          onChange={(e) => setNewBill({ ...newBill, miscellaneous: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">CGST (%)</label>
                        <select
                          disabled
                          value={newBill.cgst}
                          onChange={(e) => setNewBill({ ...newBill, cgst: parseFloat(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value={2.5}>2.5%</option>
                          <option value={4}>4%</option>
                          <option value={6}>6%</option>
                          <option value={9}>9%</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">SGST (%)</label>
                        <select
                          disabled
                          value={newBill.sgst}
                          onChange={(e) => setNewBill({ ...newBill, sgst: parseFloat(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        >
                          <option value={2.5}>2.5%</option>
                          <option value={4}>4%</option>
                          <option value={6}>6%</option>
                          <option value={9}>9%</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Discount </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.discount}
                          onChange={(e) => setNewBill({ ...newBill, discount: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Advance </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.advance}
                          onChange={(e) => setNewBill({ ...newBill, advance: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                      <select
                        value={newBill.paymentMethod || 1}
                        onChange={(e) => setNewBill({ ...newBill, paymentMethod: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      >
                        <option value={1}>Cash</option>
                        <option value={2}>Card</option>
                        <option value={3}>UPI</option>
                        <option value={4}>Bank Transfer</option>
                        <option value={5}>Other</option>
                      </select>
                    </div>

                    <button
                      onClick={createBill}
                      className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors duration-200 font-medium flex items-center justify-center disabled:opacity-50"
                      disabled={isCreatingBill}
                      style={{ backgroundColor: '#16a34a', color: 'white' }}
                    >
                      {isCreatingBill ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8 8 0 018 8 8 0 01-8 8z"></path>
                          </svg>
                          Creating Bill...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Generate Bill
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Right Side - Modern Bill Preview - Hidden on Mobile */}
                <div className="hidden sm:flex flex-1 bg-[#f0f2f5] overflow-y-auto">
                  <ModernBillPreview bill={newBill} hotel={hotel} billNumber={Number(hotel?.billNumber || 0) + 1} />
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

                  {selectedBill.companyName && (
                    <div>
                      <p className="text-sm text-gray-500">Company/Organization</p>
                      <p className="text-lg font-medium text-gray-900">{selectedBill.companyName}</p>
                    </div>
                  )}

                  {selectedBill.companyGstNumber && (
                    <div>
                      <p className="text-sm text-gray-500">Company GST Number</p>
                      <p className="text-lg font-medium text-gray-900">{selectedBill.companyGstNumber}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500">Room Rent</p>
                    <p className="text-lg font-medium text-gray-900">₹{parseFloat(selectedBill.roomRent || 0).toFixed(2)}</p>
                  </div>

                  {parseFloat(selectedBill.extraCharges) > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Extra Charges</p>
                      <p className="text-lg font-medium text-gray-900">₹{parseFloat(selectedBill.extraCharges).toFixed(2)}</p>
                    </div>
                  )}

                  {parseFloat(selectedBill.miscellaneous) > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Restaurant Amount</p>
                      <p className="text-lg font-medium text-gray-900">₹{parseFloat(selectedBill.miscellaneous).toFixed(2)}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500">CGST / SGST</p>
                    <p className="text-lg font-medium text-gray-900">{selectedBill.cgst}% / {selectedBill.sgst}%</p>
                  </div>

                  {parseFloat(selectedBill.discount) > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Discount</p>
                      <p className="text-lg font-medium text-red-600">-₹{parseFloat(selectedBill.discount).toFixed(2)}</p>
                    </div>
                  )}

                  {parseFloat(selectedBill.advance) > 0 && (
                    <div>
                      <p className="text-sm text-gray-500">Advance Paid</p>
                      <p className="text-lg font-medium text-red-600">-₹{parseFloat(selectedBill.advance).toFixed(2)}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500">Balance Due</p>
                    <p className="text-2xl font-bold text-green-600">₹{parseFloat(selectedBill.totalAmount).toFixed(2)}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Payment Method</p>
                    <p className="text-lg font-medium text-gray-900">{getPaymentMethodName(selectedBill.paymentMethod)}</p>
                  </div>

                  {(selectedBill.roomNo || selectedBill.roomNumber) && (
                    <div>
                      <p className="text-sm text-gray-500">Room Number</p>
                      <p className="text-lg font-medium text-gray-900">{selectedBill.roomNo || selectedBill.roomNumber}</p>
                    </div>
                  )}

                  {selectedBill.thirdParty && (
                    <div>
                      <p className="text-sm text-gray-500">Third Party Booking</p>
                      <p className="text-lg font-medium text-gray-900">{selectedBill.thirdParty}</p>
                    </div>
                  )}

                  {selectedBill.mealPlan && (
                    <div>
                      <p className="text-sm text-gray-500">Meal Plan</p>
                      <p className="text-lg font-medium text-gray-900">
                        {selectedBill.mealPlan === 'MAP' ? 'MAP (Modified American Plan)' : selectedBill.mealPlan === 'CP' ? 'CP (Continental Plan)' : 'AP (American Plan)'}
                      </p>
                    </div>
                  )}

                  {selectedBill.arrivalDate && (
                    <div>
                      <p className="text-sm text-gray-500">Arrival Date & Time</p>
                      <p className="text-lg font-medium text-gray-900">
                        {formatDate(selectedBill.arrivalDate)}
                      </p>
                    </div>
                  )}

                  {selectedBill.departureDate && (
                    <div>
                      <p className="text-sm text-gray-500">Departure Date & Time</p>
                      <p className="text-lg font-medium text-gray-900">
                        {formatDate(selectedBill.departureDate)}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <span className={`inline-block px-3 py-1 text-sm rounded-full ${selectedBill.status === 'paid'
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
                    <p className="text-sm text-gray-600">Phone: {hotel?.phone || '-'}, {hotel?.secondaryPhone || ''}</p>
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
                    <p className="font-medium">{selectedBill.guestName || 'Guest Name'}</p>
                    {selectedBill.companyName && <p className="text-sm">Company: {selectedBill.companyName}</p>}
                    {selectedBill.companyGstNumber && <p className="text-sm">Company GST: {selectedBill.companyGstNumber}</p>}
                    {(selectedBill.roomNo || selectedBill.roomNumber) && (
                      <p className="text-sm">Room: {selectedBill.roomNo || selectedBill.roomNumber}</p>
                    )}
                    {selectedBill.arrivalDate && <p className="text-sm">Arrival: {formatDate(selectedBill.arrivalDate)}</p>}
                    {selectedBill.departureDate && <p className="text-sm">Departure: {formatDate(selectedBill.departureDate)}</p>}
                    {selectedBill.paymentMethod && <p className="text-sm">Payment Method: {getPaymentMethodName(selectedBill.paymentMethod)}</p>}
                  </div>

                  {/* ✅ Full breakdown table for view modal */}
                  <BillBreakdownTable bill={selectedBill} />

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
      {/* ── EDIT BILL MODAL ─────────────────────────────────────── */}
      {isEditModalOpen && editingBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-amber-100 rounded-lg p-2">
                    <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Edit Bill #{editingBill.billNumber}</h2>
                    <p className="text-xs text-gray-500">Update the bill details below</p>
                  </div>
                </div>
                <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number *</label>
                  <input type="number" value={editingBill.billNumber || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, billNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name *</label>
                  <input type="text" value={editingBill.guestName}
                    onChange={(e) => setEditingBill({ ...editingBill, guestName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company/Organization Name</label>
                  <input type="text" value={editingBill.companyName || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, companyName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company GST Number</label>
                  <input type="text" value={editingBill.companyGstNumber || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, companyGstNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                  <input type="text" value={editingBill.roomNo || editingBill.roomNumber || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, roomNo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Rent *</label>
                  <input type="number" value={editingBill.roomRent}
                    onChange={(e) => setEditingBill({ ...editingBill, roomRent: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Third Party Booking (If any)</label>
                  <select value={editingBill.thirdParty || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, thirdParty: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  >
                    <option value="">None / Direct</option>
                    <option value="MMT">MMT</option>
                    <option value="Goibibo">Goibibo</option>
                    <option value="Cleartrip">Cleartrip</option>
                    <option value="Agoda">Agoda</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Meal Plan</label>
                  <select value={editingBill.mealPlan || ''}
                    onChange={(e) => setEditingBill({ ...editingBill, mealPlan: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  >
                    <option value="">None</option>
                    <option value="MAP">MAP (Modified American Plan)</option>
                    <option value="CP">CP (Continental Plan)</option>
                    <option value="AP">AP (American Plan)</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Arrival Date & Time</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={editArrivalDatePart}
                      onChange={(e) => {
                        const d = e.target.value;
                        setEditArrivalDatePart(d);
                        setEditingBill(prev => ({ ...prev, arrivalDate: combineDateTime(d, editArrivalHour, editArrivalMinute, editArrivalAmPm) }));
                      }}
                      className="flex-1 min-w-0 px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    />
                    <select
                      value={editArrivalHour}
                      onChange={(e) => {
                        const h = e.target.value;
                        setEditArrivalHour(h);
                        setEditingBill(prev => ({ ...prev, arrivalDate: combineDateTime(editArrivalDatePart, h, editArrivalMinute, editArrivalAmPm) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <span className="self-center font-bold">:</span>
                    <select
                      value={editArrivalMinute}
                      onChange={(e) => {
                        const m = e.target.value;
                        setEditArrivalMinute(m);
                        setEditingBill(prev => ({ ...prev, arrivalDate: combineDateTime(editArrivalDatePart, editArrivalHour, m, editArrivalAmPm) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={editArrivalAmPm}
                      onChange={(e) => {
                        const a = e.target.value;
                        setEditArrivalAmPm(a);
                        setEditingBill(prev => ({ ...prev, arrivalDate: combineDateTime(editArrivalDatePart, editArrivalHour, editArrivalMinute, a) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Departure Date & Time</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={editDepartureDatePart}
                      onChange={(e) => {
                        const d = e.target.value;
                        setEditDepartureDatePart(d);
                        setEditingBill(prev => ({ ...prev, departureDate: combineDateTime(d, editDepartureHour, editDepartureMinute, editDepartureAmPm) }));
                      }}
                      className="flex-1 min-w-0 px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    />
                    <select
                      value={editDepartureHour}
                      onChange={(e) => {
                        const h = e.target.value;
                        setEditDepartureHour(h);
                        setEditingBill(prev => ({ ...prev, departureDate: combineDateTime(editDepartureDatePart, h, editDepartureMinute, editDepartureAmPm) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <span className="self-center font-bold">:</span>
                    <select
                      value={editDepartureMinute}
                      onChange={(e) => {
                        const m = e.target.value;
                        setEditDepartureMinute(m);
                        setEditingBill(prev => ({ ...prev, departureDate: combineDateTime(editDepartureDatePart, editDepartureHour, m, editDepartureAmPm) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={editDepartureAmPm}
                      onChange={(e) => {
                        const a = e.target.value;
                        setEditDepartureAmPm(a);
                        setEditingBill(prev => ({ ...prev, departureDate: combineDateTime(editDepartureDatePart, editDepartureHour, editDepartureMinute, a) }));
                      }}
                      className="w-16 px-1 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Extra Charges</label>
                  <input type="number" value={editingBill.extraCharges || ''} placeholder="0"
                    onChange={(e) => setEditingBill({ ...editingBill, extraCharges: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant Amount</label>
                  <input type="number" value={editingBill.miscellaneous || ''} placeholder="0"
                    onChange={(e) => setEditingBill({ ...editingBill, miscellaneous: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CGST (%)</label>
                  <select value={editingBill.cgst}
                    onChange={(e) => setEditingBill({ ...editingBill, cgst: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  >
                    <option value={2.5}>2.5%</option>
                    <option value={4}>4%</option>
                    <option value={6}>6%</option>
                    <option value={9}>9%</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SGST (%)</label>
                  <select value={editingBill.sgst}
                    onChange={(e) => setEditingBill({ ...editingBill, sgst: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  >
                    <option value={2.5}>2.5%</option>
                    <option value={4}>4%</option>
                    <option value={6}>6%</option>
                    <option value={9}>9%</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount</label>
                  <input type="number" value={editingBill.discount || ''} placeholder="0"
                    onChange={(e) => setEditingBill({ ...editingBill, discount: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Advance</label>
                  <input type="number" value={editingBill.advance || ''} placeholder="0"
                    onChange={(e) => setEditingBill({ ...editingBill, advance: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <select value={editingBill.paymentMethod || 1}
                    onChange={(e) => setEditingBill({ ...editingBill, paymentMethod: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  >
                    <option value={1}>Cash</option>
                    <option value={2}>Card</option>
                    <option value={3}>UPI</option>
                    <option value={4}>Bank Transfer</option>
                    <option value={5}>Other</option>
                  </select>
                </div>
              </div>

              {/* Live total preview */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex justify-between items-center">
                <span className="text-sm font-medium text-amber-800">Updated Balance Due</span>
                <span className="text-xl font-bold text-amber-700">
                  ₹{calculateTotalAmount(editingBill).finalTotal}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button onClick={saveEditBill}
                  className="flex-1 px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Toast Notification */}
      {toast.visible && (
        <div
          className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transform transition-all duration-300 ${toast.type === 'success'
            ? 'bg-green-500 text-white'
            : 'bg-red-500 text-white'
            }`}
          style={{
            animation: 'slideIn 0.3s ease-out'
          }}
        >
          <div className="flex items-center">
            {toast.type === 'success' ? (
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
            <span className="font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      <style jsx="true">{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default HotelDashboard;