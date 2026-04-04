import { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

const HotelDashboard = () => {
  const [bills, setBills] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [userRole, setUserRole] = useState('');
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
    companyName: ""
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);
  const [billsPerPage] = useState(10);
  const [arrivalDateFilter, setArrivalDateFilter] = useState("");
  const [isLoadingBills, setIsLoadingBills] = useState(false);
  const navigate = useNavigate();

  const showToast = (message, type = 'success') => {
    setToast({ message, type, visible: true });
    setTimeout(() => {
      setToast({ message: '', type: '', visible: false });
    }, 3000);
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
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
        setHotel(res.data.data);
        localStorage.setItem("hotelName", res.data.data.name);
        setUserRole(res.data.data.role || 'hotel');
      } catch (apiErr) {
        console.error("Failed to fetch hotel details from API:", apiErr);
        if (apiErr.response?.status === 401) {
          // Token expired or invalid, redirect to login
          localStorage.removeItem("token");
          navigate("/login");
        } else {
          setHotel({ name: "Hotel" });
        }
      }
    } catch (err) {
      console.error("Failed to fetch hotel details:", err);
      setHotel({ name: "Hotel" });
    }
  };

  const fetchBills = async (page = 1, arrivalDate = arrivalDateFilter) => {
    setIsLoadingBills(true);
    try {
      const url = `/bills?page=${page}&limit=${billsPerPage}${arrivalDate ? `&arrivalDate=${arrivalDate}` : ''}`;
      const res = await api.get(url);

      if (res.data && res.data.bills && Array.isArray(res.data.bills)) {
        setBills(res.data.bills);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setCurrentPage(res.data.pagination?.currentPage || page);
        setTotalBills(res.data.pagination?.totalBills || res.data.bills.length);
      } else if (Array.isArray(res.data)) {
        setBills(res.data);
        setTotalPages(1);
        setCurrentPage(page);
        setTotalBills(res.data.length);
      } else {
        setBills([]);
        setTotalPages(1);
        setCurrentPage(page);
        setTotalBills(0);
      }
    } catch (err) {
      console.error("Failed to fetch bills:", err);
      setBills([]);
      setTotalPages(1);
      setCurrentPage(page);
      setTotalBills(0);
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
    if (!newBill.guestName || !newBill.roomRent) {
      showToast("Please fill in all required fields", 'error');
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
        companyName: ""
      });
      setShowCreateForm(false);
    } catch (error) {
      console.error("Error creating bill:", error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || "Failed to create bill. Please try again.";
      showToast(errorMessage, 'error');
    }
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

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("hotelName");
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
              background: linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%);
              color: #fff;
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
            .hotel-sub  { font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 4px; line-height: 1.6; }
            .banner-right { text-align: right; }
            .invoice-label {
              font-size: 11px; font-weight: 600; letter-spacing: 3px;
              color: rgba(255,255,255,0.5); text-transform: uppercase; margin-bottom: 6px;
            }
            .invoice-number { font-size: 32px; font-weight: 700; color: #e2b96f; }
            .invoice-date   { font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 4px; }

            /* ── GOLD ACCENT BAR ── */
            .accent-bar {
              height: 5px;
              background: linear-gradient(90deg, #e2b96f, #f5d58e, #e2b96f);
            }

            /* ── BODY CONTENT ── */
            .content { padding: 36px 48px; flex: 1; display: flex; flex-direction: column; gap: 28px; }

            /* ── INFO CARDS ROW ── */
            .info-row { display: flex; gap: 16px; }
            .info-card {
              flex: 1; background: #f5f5f5; border: 1px solid #333333;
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
            thead tr {
              background: linear-gradient(135deg, #1a1a2e, #0f3460);
              color: #fff;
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
              color: #cc0000; font-style: italic;
            }

            /* ── BALANCE DUE ── */
            .balance-section {
              background: linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%);
              border-radius: 12px; padding: 22px 28px;
              display: flex; justify-content: space-between; align-items: center;
            }
            .balance-label { color: rgba(255,255,255,0.7); font-size: 13px; font-weight: 500; }
            .balance-label span { display: block; color: #fff; font-size: 17px; font-weight: 700; margin-top: 2px; }
            .balance-amount { font-size: 36px; font-weight: 800; color: #e2b96f; letter-spacing: -1px; }

            /* ── FOOTER ── */
            .footer {
              background: #333333; border-top: 1px solid #1a1a2e;
              padding: 20px 48px; display: flex;
              justify-content: space-between; align-items: center;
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
                ${(bill.roomNo || bill.roomNumber) ? `<div class="info-card-sub">Room No: <strong>${bill.roomNo || bill.roomNumber}</strong></div>` : ''}
              </div>

              <div class="info-card">
                <div class="info-card-label">Check-In / Check-Out</div>
                <div class="info-card-value">${bill.arrivalDate ? new Date(bill.arrivalDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</div>
                ${bill.departureDate ? `<div class="info-card-sub">Check-Out: <strong>${new Date(bill.departureDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></div>` : ''}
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
    // Directly trigger print dialog — no viewing, just print
    printWindow.onload = () => printWindow.print();
    printWindow.print();
  };

  // ─── View bill in modern UI (new tab, no print) ───────────────────────────────
  const viewBillModern = (bill) => {
    const { rows: printRows, finalTotal: printFinalTotal } = buildBillTableHTML(bill);
    const logoUrl = `/${hotel?.username || 'estay'}.png`;

    const printReadyHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title></title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
            * { box-sizing: border-box; margin: 0; padding: 0; }
            @page { size: A4; margin: 0; }
            body {
              font-family: 'Inter', Arial, sans-serif;
              background: #fff; color: #1a1a2e;
              width: 210mm; min-height: 297mm;
              margin: 0 auto; display: flex; flex-direction: column;
            }
            .banner { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%); color: #fff; padding: 36px 48px 30px; display: flex; justify-content: space-between; align-items: center; }
            .banner-left { display: flex; align-items: center; gap: 18px; }
            .logo-circle { width: 72px; height: 72px; border-radius: 50%; background: rgba(255,255,255,0.15); border: 2px solid rgba(255,255,255,0.3); display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; }
            .logo-circle img { width: 100%; height: 100%; object-fit: contain; }
            .logo-initials { font-size: 26px; font-weight: 700; color: #fff; }
            .hotel-name { font-size: 26px; font-weight: 700; }
            .hotel-sub { font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 4px; line-height: 1.7; }
            .banner-right { text-align: right; }
            .invoice-label { font-size: 11px; font-weight: 600; letter-spacing: 3px; color: rgba(255,255,255,0.5); text-transform: uppercase; margin-bottom: 6px; }
            .invoice-number { font-size: 32px; font-weight: 700; color: #e2b96f; }
            .invoice-date { font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 4px; }
            .accent-bar { height: 5px; background: linear-gradient(90deg, #e2b96f, #f5d58e, #e2b96f); }
            .content { padding: 36px 48px; flex: 1; display: flex; flex-direction: column; gap: 28px; }
            .info-row { display: flex; gap: 16px; }
            .info-card { flex: 1; background: #f8f9ff; border: 1px solid #e8eaf6; border-radius: 10px; padding: 18px 20px; }
            .info-card-label { font-size: 10px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: #8892b0; margin-bottom: 10px; }
            .info-card-value { font-size: 15px; font-weight: 600; color: #1a1a2e; line-height: 1.5; }
            .info-card-sub { font-size: 12px; color: #6b7280; margin-top: 3px; }
            .stay-badge { display: inline-block; background: #e2b96f; color: #1a1a2e; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; margin-top: 6px; }
            .section-title { font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #8892b0; margin-bottom: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
            thead tr { background: linear-gradient(135deg, #1a1a2e, #0f3460); color: #fff; }
            thead th { padding: 12px 16px; font-weight: 600; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; }
            thead th:last-child { text-align: right; }
            tbody tr { border-bottom: 1px solid #f0f0f8; }
            tbody tr:nth-child(even) { background: #fafafa; }
            tbody td { padding: 12px 16px; color: #374151; }
            tbody td:last-child { text-align: right; font-weight: 500; }
            tr.row-subtotal td { background: #f0f2ff; font-weight: 700; color: #1a1a2e; border-top: 2px solid #e8eaf6; }
            tr.row-tax td { color: #4b5563; font-size: 13px; }
            tr.row-total-tax td { background: #e8eaf6; font-weight: 700; color: #1a1a2e; }
            tr.row-deduction td { color: #dc2626; font-style: italic; }
            .balance-section { background: linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%); border-radius: 12px; padding: 22px 28px; display: flex; justify-content: space-between; align-items: center; }
            .balance-label { color: rgba(255,255,255,0.7); font-size: 13px; font-weight: 500; }
            .balance-label span { display: block; color: #fff; font-size: 17px; font-weight: 700; margin-top: 2px; }
            .balance-amount { font-size: 36px; font-weight: 800; color: #e2b96f; letter-spacing: -1px; }
            .footer { background: #f8f9ff; border-top: 1px solid #e8eaf6; padding: 20px 48px; display: flex; justify-content: space-between; align-items: center; }
            .footer-msg { font-size: 13px; font-style: italic; color: #6b7280; }
            .footer-brand { font-size: 11px; color: #9ca3af; text-align: right; }
            .footer-brand strong { display: block; color: #4b5563; }
          </style>
        </head>
        <body>
          <div class="banner">
            <div class="banner-left">
              <div class="logo-circle">
                ${logoUrl ? `<img src="${logoUrl}" alt="logo"/>` : `<span class="logo-initials">${(hotel?.name || 'H').charAt(0).toUpperCase()}</span>`}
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
          <div class="accent-bar"></div>
          <div class="content">
            <div class="info-row">
              <div class="info-card">
                <div class="info-card-label">Guest</div>
                <div class="info-card-value">${bill.guestName}</div>
                ${(bill.roomNo || bill.roomNumber) ? `<div class="info-card-sub">Room No: <strong>${bill.roomNo || bill.roomNumber}</strong></div>` : ''}
              </div>
              <div class="info-card">
                <div class="info-card-label">Check-In / Check-Out</div>
                <div class="info-card-value">${bill.arrivalDate ? new Date(bill.arrivalDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</div>
                ${bill.departureDate ? `<div class="info-card-sub">Check-Out: <strong>${new Date(bill.departureDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></div>` : ''}
                ${stayDays ? `<div class="stay-badge">${stayDays} Night${stayDays > 1 ? 's' : ''}</div>` : ''}
              </div>
              <div class="info-card">
                <div class="info-card-label">Bill Details</div>
                <div class="info-card-value">Invoice #${bill.billNumber || 'N/A'}</div>
                <div class="info-card-sub">Date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
              </div>
            </div>
            <div>
              <div class="section-title">Charge Breakdown</div>
              <table>
                <thead><tr><th style="width:65%;text-align:left">Description</th><th>Amount (₹)</th></tr></thead>
                <tbody>${printRows}</tbody>
              </table>
            </div>
            <div class="balance-section">
              <div class="balance-label">Amount Payable<span>Balance Due</span></div>
              <div class="balance-amount">${printFinalTotal}</div>
            </div>
          </div>
          <div class="footer">
            <div class="footer-msg">🙏 Thank you for choosing ${hotel?.name || 'us'}. We look forward to welcoming you again!</div>
            <div class="footer-brand"><strong>${hotel?.name || ''}</strong>${hotel?.gstNumber ? `GST: ${hotel.gstNumber}` : ''}</div>
          </div>
        </body>
      </html>
    `;

    // Encode the print HTML safely - store in a data attribute to avoid JS string escaping issues
    const b64Print = btoa(unescape(encodeURIComponent(printReadyHTML)));

    const { rows, finalTotal } = buildBillTableHTML(bill);
    const viewWindow = window.open('', '_blank');
    viewWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bill #${bill.billNumber || 'N/A'} — ${hotel?.name || 'Hotel'}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Inter', Arial, sans-serif;
              background: #f0f2f5;
              color: #1a1a2e;
              min-height: 100vh;
              padding: 32px 16px;
            }
            .page {
              width: 210mm; max-width: 100%; margin: 0 auto;
              background: #fff;
              border-radius: 16px;
              box-shadow: 0 20px 60px rgba(0,0,0,0.12);
              overflow: hidden;
              display: flex; flex-direction: column;
            }
            /* ── BANNER ── */
            .banner {
              background: linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%);
              color: #fff; padding: 36px 48px 30px;
              display: flex; justify-content: space-between; align-items: center;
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
            .logo-initials { font-size: 26px; font-weight: 700; color: #fff; }
            .hotel-name { font-size: 26px; font-weight: 700; }
            .hotel-sub  { font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 4px; line-height: 1.7; }
            .banner-right { text-align: right; }
            .invoice-label { font-size: 11px; font-weight: 600; letter-spacing: 3px; color: rgba(255,255,255,0.5); text-transform: uppercase; margin-bottom: 6px; }
            .invoice-number { font-size: 32px; font-weight: 700; color: #e2b96f; }
            .invoice-date   { font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 4px; }
            /* ── GOLD BAR ── */
            .accent-bar { height: 5px; background: linear-gradient(90deg, #e2b96f, #f5d58e, #e2b96f); }
            /* ── CONTENT ── */
            .content { padding: 36px 48px; display: flex; flex-direction: column; gap: 28px; }
            /* ── INFO CARDS ── */
            .info-row { display: flex; gap: 16px; }
            .info-card {
              flex: 1; background: #f8f9ff; border: 1px solid #e8eaf6;
              border-radius: 10px; padding: 18px 20px;
            }
            .info-card-label { font-size: 10px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: #8892b0; margin-bottom: 10px; }
            .info-card-value { font-size: 15px; font-weight: 600; color: #1a1a2e; line-height: 1.5; }
            .info-card-sub   { font-size: 12px; color: #6b7280; margin-top: 3px; }
            .stay-badge {
              display: inline-block; background: #e2b96f; color: #1a1a2e;
              font-size: 11px; font-weight: 700; padding: 3px 10px;
              border-radius: 20px; margin-top: 6px;
            }
            /* ── TABLE ── */
            .section-title { font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #8892b0; margin-bottom: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
            thead tr { background: linear-gradient(135deg, #1a1a2e, #0f3460); color: #fff; }
            thead th { padding: 12px 16px; font-weight: 600; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; }
            thead th:last-child { text-align: right; }
            tbody tr { border-bottom: 1px solid #f0f0f8; }
            tbody tr:nth-child(even) { background: #fafafa; }
            tbody td { padding: 12px 16px; color: #374151; }
            tbody td:last-child { text-align: right; font-weight: 500; }
            tr.row-subtotal td { background: #f0f2ff; font-weight: 700; color: #1a1a2e; border-top: 2px solid #e8eaf6; }
            tr.row-tax td { color: #4b5563; font-size: 13px; }
            tr.row-total-tax td { background: #e8eaf6; font-weight: 700; color: #1a1a2e; }
            tr.row-deduction td { color: #dc2626; font-style: italic; }
            /* ── BALANCE ── */
            .balance-section {
              background: linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%);
              border-radius: 12px; padding: 22px 28px;
              display: flex; justify-content: space-between; align-items: center;
            }
            .balance-label { color: rgba(255,255,255,0.7); font-size: 13px; font-weight: 500; }
            .balance-label span { display: block; color: #fff; font-size: 17px; font-weight: 700; margin-top: 2px; }
            .balance-amount { font-size: 36px; font-weight: 800; color: #e2b96f; letter-spacing: -1px; }
            /* ── FOOTER ── */
            .footer {
              background: #f8f9ff; border-top: 1px solid #e8eaf6;
              padding: 20px 48px; display: flex; justify-content: space-between; align-items: center;
            }
            .footer-msg { font-size: 13px; font-style: italic; color: #6b7280; }
            .footer-brand { font-size: 11px; color: #9ca3af; text-align: right; }
            .footer-brand strong { display: block; color: #4b5563; }
            /* ── PRINT BUTTON ── */
            #print-frame { display: none; position: fixed; }
            .print-btn-wrap { width: 210mm; max-width: 100%; margin: 20px auto 40px; }
            .print-btn {
              display: flex; align-items: center; justify-content: center; gap: 10px;
              width: 100%; padding: 16px;
              background: linear-gradient(135deg, #1a1a2e, #0f3460);
              color: #e2b96f; border: none; border-radius: 12px;
              font-size: 15px; font-weight: 600; cursor: pointer; letter-spacing: 1px;
              box-shadow: 0 4px 15px rgba(15,52,96,0.3);
            }
            .print-btn:hover { opacity: 0.88; }
            @media print { .print-btn-wrap { display: none !important; } body { background: #fff; padding: 0; } .page { border-radius: 0; box-shadow: none; } }
          </style>
          <script>
            function triggerPrint() {
              var iframe = document.getElementById('print-frame');
              var b64 = iframe.getAttribute('data-src');
              var html = decodeURIComponent(escape(atob(b64)));
              var blob = new Blob([html], {type: 'text/html'});
              iframe.onload = function() {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
              };
              iframe.src = URL.createObjectURL(blob);
            }
          </script>
        </head>
        <body>
          <iframe id="print-frame" data-src="${b64Print}"></iframe>
          <div class="page">
            <div class="banner">
              <div class="banner-left">
                <div class="logo-circle">
                  ${logoUrl
        ? `<img src="${logoUrl}" alt="logo"/>`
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
            <div class="accent-bar"></div>
            <div class="content">
              <div class="info-row">
                <div class="info-card">
                  <div class="info-card-label">Guest</div>
                  <div class="info-card-value">${bill.guestName}</div>
                  ${(bill.roomNo || bill.roomNumber) ? `<div class="info-card-sub">Room No: <strong>${bill.roomNo || bill.roomNumber}</strong></div>` : ''}
                </div>
                <div class="info-card">
                  <div class="info-card-label">Check-In / Check-Out</div>
                  <div class="info-card-value">${bill.arrivalDate ? new Date(bill.arrivalDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</div>
                  ${bill.departureDate ? `<div class="info-card-sub">Check-Out: <strong>${new Date(bill.departureDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></div>` : ''}
                  ${stayDays ? `<div class="stay-badge">${stayDays} Night${stayDays > 1 ? 's' : ''}</div>` : ''}
                </div>
                <div class="info-card">
                  <div class="info-card-label">Bill Details</div>
                  <div class="info-card-value">Invoice #${bill.billNumber || 'N/A'}</div>
                  <div class="info-card-sub">Date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
              <div>
                <div class="section-title">Charge Breakdown</div>
                <table>
                  <thead>
                    <tr>
                      <th style="width:65%;text-align:left">Description</th>
                      <th>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>${rows}</tbody>
                </table>
              </div>
              <div class="balance-section">
                <div class="balance-label">
                  Amount Payable
                  <span>Balance Due</span>
                </div>
                <div class="balance-amount">${finalTotal}</div>
              </div>
            </div>
            <div class="footer">
              <div class="footer-msg">🙏 Thank you for choosing ${hotel?.name || 'us'}. We look forward to welcoming you again!</div>
              <div class="footer-brand">
                <strong>${hotel?.name || ''}</strong>
                ${hotel?.gstNumber ? `GST: ${hotel.gstNumber}` : ''}
              </div>
            </div>
          </div>
          <div class="print-btn-wrap">
            <button class="print-btn" onclick="triggerPrint()">
              🖨️ &nbsp; Print this Bill
            </button>
          </div>
        </body>
      </html>
    `);
    viewWindow.document.close();
  };

  const openEditBill = (bill) => {
    setEditingBill({ ...bill });
    setIsEditModalOpen(true);
  };

  const saveEditBill = async () => {
    if (!editingBill.guestName || !editingBill.roomRent) {
      alert("Please fill in all required fields");
      return;
    }
    const calculated = calculateTotalAmount(editingBill);
    const billToUpdate = {
      ...editingBill,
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
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedBill(null);
  };

  const handlePageChange = (page) => {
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
          background: '#fff', borderRadius: '14px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.10)', overflow: 'hidden',
          fontFamily: 'Inter, Arial, sans-serif', fontSize: '13px', color: '#1a1a2e'
        }}>

          {/* ── BANNER ── */}
          <div style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)',
            color: '#fff', padding: '22px 28px',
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
                  : <span style={{ fontSize: '20px', fontWeight: 700, color: '#fff' }}>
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
                {bill.roomNo && <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>Room: <strong>{bill.roomNo}</strong></div>}
              </div>

              {/* Stay Card */}
              <div style={{ flex: 1, background: '#f8f9ff', border: '1px solid #e8eaf6', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase', color: '#8892b0', marginBottom: '6px' }}>Check-In / Check-Out</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  {bill.arrivalDate ? new Date(bill.arrivalDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </div>
                {bill.departureDate && (
                  <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                    Check-Out: <strong>{new Date(bill.departureDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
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
                  <tr style={{ background: 'linear-gradient(135deg, #1a1a2e, #0f3460)', color: '#fff' }}>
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
              background: 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)',
              borderRadius: '10px', padding: '16px 20px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px' }}>Amount Payable</div>
                <div style={{ color: '#fff', fontSize: '14px', fontWeight: 700, marginTop: '2px' }}>Balance Due</div>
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
                  Hi {hotel?.name || 'Hotel'} team,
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
                        setArrivalDateFilter(e.target.value);
                        fetchBills(1, e.target.value);
                      }}
                      className="border border-gray-300 rounded-md px-2 sm:px-3 py-1.5 text-xs sm:text-sm focus:ring-blue-500 focus:border-blue-500 outline-none w-full sm:w-auto"
                    />
                    {arrivalDateFilter && (
                      <button
                        onClick={() => {
                          setArrivalDateFilter("");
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
            {isLoadingBills ? (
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
                <div className="space-y-3 sm:space-y-4">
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
                                <span className="font-medium">Arrival:</span> {new Date(bill.arrivalDate).toLocaleDateString('en-GB')}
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
                            <span className="sm:hidden">🖨</span>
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
                              <span className="sm:hidden">✏</span>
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
                              <span className="sm:hidden">🗑</span>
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
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Company/Organization Name (Optional)</label>
                      <input
                        type="text"
                        placeholder="Enter company/organization name"
                        value={newBill.companyName}
                        onChange={(e) => setNewBill({ ...newBill, companyName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Room Number</label>
                      <input
                        type="text"
                        placeholder="Enter room number"
                        value={newBill.roomNo}
                        onChange={(e) => setNewBill({ ...newBill, roomNo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Arrival Date</label>
                        <input
                          type="date"
                          value={newBill.arrivalDate}
                          onChange={(e) => setNewBill({ ...newBill, arrivalDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Departure Date</label>
                        <input
                          type="date"
                          value={newBill.departureDate}
                          onChange={(e) => setNewBill({ ...newBill, departureDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Room Rent *</label>
                      <input
                        type="number"
                        placeholder="Enter room rent"
                        value={newBill.roomRent}
                        onChange={(e) => setNewBill({ ...newBill, roomRent: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Extra Charges (Optional)</label>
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
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Discount (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.discount}
                          onChange={(e) => setNewBill({ ...newBill, discount: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Advance (Optional)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newBill.advance}
                          onChange={(e) => setNewBill({ ...newBill, advance: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                        />
                      </div>
                    </div>

                    {/* Mobile Preview Button */}
                    <div className="sm:hidden">
                      <button
                        onClick={() => viewBillModern(newBill)}
                        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors duration-200 font-medium mb-3"
                      >
                        <svg className="w-4 h-4 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Preview Bill
                      </button>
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
                        {new Date(selectedBill.arrivalDate).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                  )}

                  {selectedBill.departureDate && (
                    <div>
                      <p className="text-sm text-gray-500">Departure Date</p>
                      <p className="text-lg font-medium text-gray-900">
                        {new Date(selectedBill.departureDate).toLocaleDateString('en-GB')}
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
                    {(selectedBill.roomNo || selectedBill.roomNumber) && (
                      <p className="text-sm">Room: {selectedBill.roomNo || selectedBill.roomNumber}</p>
                    )}
                    {selectedBill.arrivalDate && <p className="text-sm">Arrival: {formatDate(selectedBill.arrivalDate)}</p>}
                    {selectedBill.departureDate && <p className="text-sm">Departure: {formatDate(selectedBill.departureDate)}</p>}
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name *</label>
                  <input type="text" value={editingBill.guestName}
                    onChange={(e) => setEditingBill({ ...editingBill, guestName: e.target.value })}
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Arrival Date</label>
                  <input type="date" value={editingBill.arrivalDate ? editingBill.arrivalDate.substring(0, 10) : ''}
                    onChange={(e) => setEditingBill({ ...editingBill, arrivalDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Departure Date</label>
                  <input type="date" value={editingBill.departureDate ? editingBill.departureDate.substring(0, 10) : ''}
                    onChange={(e) => setEditingBill({ ...editingBill, departureDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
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
          className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transform transition-all duration-300 ${
            toast.type === 'success' 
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