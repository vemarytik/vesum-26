// VESUM - Smart Parking Access Management Platform
// Production JavaScript - Optimized for vesum.shop domain

let map;
let markers = [];

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    checkUserLogin();
    loadBookingHistory();
    updateHomeStats();
    updateAdminStats();
}

function getSocieties() {
    const stored = localStorage.getItem('vesumSocieties');
    if (stored) return JSON.parse(stored);
    
    const defaultSocieties = [
        { name: "Greenwood Heights", lat: 19.0760, lng: 72.8777, slots: 20, available: 8, price: 20 },
        { name: "Palm Grove Apartments", lat: 19.0896, lng: 72.8656, slots: 15, available: 5, price: 25 },
        { name: "Sunrise Residency", lat: 19.0644, lng: 72.8700, slots: 25, available: 12, price: 18 },
        { name: "Ocean View Society", lat: 19.0520, lng: 72.8820, slots: 18, available: 0, price: 22 },
        { name: "Royal Gardens", lat: 19.0820, lng: 72.8920, slots: 22, available: 3, price: 20 },
    ];
    localStorage.setItem('vesumSocieties', JSON.stringify(defaultSocieties));
    return defaultSocieties;
}

function saveSocieties(societies) {
    localStorage.setItem('vesumSocieties', JSON.stringify(societies));
}

function checkUserLogin() {
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const userPhone = localStorage.getItem('userPhone');
    if (userLoggedIn === 'true' && userPhone) {
        showUserProfile(userPhone);
    }
}

function showUserProfile(phone) {
    document.getElementById('userProfileNav').style.display = 'block';
    const maskedPhone = phone.substring(0, phone.length - 3) + 'XXX';
    document.getElementById('userPhoneDisplay').textContent = maskedPhone;
}

function toggleUserDropdown() {
    document.getElementById('userDropdown').classList.toggle('show');
}

window.addEventListener('click', function(e) {
    if (!e.target.matches('.user-profile') && !e.target.closest('.user-profile')) {
        const dropdown = document.getElementById('userDropdown');
        if (dropdown) dropdown.classList.remove('show');
    }
});

function showMyBookings() {
    document.getElementById('userDropdown').classList.remove('show');
    showPage('my-bookings');
    loadBookingHistory();
}

function logoutUser() {
    localStorage.removeItem('userLoggedIn');
    localStorage.removeItem('userPhone');
    document.getElementById('userProfileNav').style.display = 'none';
    document.getElementById('userDropdown').classList.remove('show');
    showPage('home');
    alert('✅ Logged out successfully!');
}

function showRegisterModal() {
    document.getElementById('registerModal').classList.add('show');
}

function closeRegisterModal() {
    document.getElementById('registerModal').classList.remove('show');
}

function registerUser() {
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const type = document.getElementById('regType').value;

    if (!name || !email || !phone) {
        alert('Please fill all fields');
        return;
    }

    const users = JSON.parse(localStorage.getItem('vesumUsers') || '[]');
    users.push({ name, email, phone, type, registeredAt: new Date().toLocaleString() });
    localStorage.setItem('vesumUsers', JSON.stringify(users));

    alert(`✅ Welcome ${name}!`);
    closeRegisterModal();
    
    document.getElementById('regName').value = '';
    document.getElementById('regEmail').value = '';
    document.getElementById('regPhone').value = '';
}

function showLoginModal() {
    document.getElementById('loginModal').classList.add('show');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('show');
    document.getElementById('phoneStep').style.display = 'block';
    document.getElementById('otpStep').style.display = 'none';
    document.getElementById('otpSentMessage').classList.remove('show');
    document.getElementById('loginPhone').value = '';
    document.getElementById('loginOTP').value = '';
}

function sendOTP() {
    const phone = document.getElementById('loginPhone').value.trim();
    if (!phone || phone.length < 10) {
        alert('Please enter a valid phone number');
        return;
    }
    document.getElementById('otpSentMessage').classList.add('show');
    document.getElementById('phoneStep').style.display = 'none';
    document.getElementById('otpStep').style.display = 'block';
}

function backToPhone() {
    document.getElementById('phoneStep').style.display = 'block';
    document.getElementById('otpStep').style.display = 'none';
    document.getElementById('otpSentMessage').classList.remove('show');
    document.getElementById('loginOTP').value = '';
}

function verifyOTP() {
    const otp = document.getElementById('loginOTP').value.trim();
    const phone = document.getElementById('loginPhone').value.trim();

    if (otp === '1234') {
        localStorage.setItem('userLoggedIn', 'true');
        localStorage.setItem('userPhone', phone);
        alert('✅ Login Successful!');
        closeLoginModal();
        showUserProfile(phone);
        if (window.pendingBooking) proceedWithBooking();
    } else {
        alert('Invalid OTP. Use 1234 for demo.');
    }
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    if (pageId === 'map') {
        setTimeout(() => { if (!map) initMap(); }, 200);
    }
}

function initMap() {
    if (map) map.remove();
    
    const societies = getSocieties();
    map = L.map('parkingMap').setView([19.0760, 72.8777], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);

    markers = [];
    societies.forEach(society => {
        let color = 'green';
        if (society.available === 0) color = 'red';
        else if (society.available <= 3) color = 'orange';

        const icon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="background: ${color}; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
            iconSize: [30, 30]
        });

        const marker = L.marker([society.lat, society.lng], { icon }).addTo(map);
        markers.push(marker);
        
        marker.bindPopup(`
            <div class="society-popup">
                <h3>${society.name}</h3>
                <p><strong>Total Slots:</strong> ${society.slots}</p>
                <p><strong>Available:</strong> ${society.available}</p>
                <p><strong>Price:</strong> ₹${society.price}/hour</p>
                ${society.available > 0 ? 
                    `<button class="btn btn-primary popup-btn" onclick="openBooking('${society.name}')">Book Now</button>` :
                    `<p style="color: red; font-weight: bold;">FULL</p>`
                }
            </div>
        `);
    });
}

function refreshMapData() {
    if (map) {
        markers.forEach(marker => map.removeLayer(marker));
        initMap();
        alert('✅ Map refreshed!');
    }
}

function findNearMe() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            map.setView([position.coords.latitude, position.coords.longitude], 15);
            L.marker([position.coords.latitude, position.coords.longitude])
                .addTo(map).bindPopup('You are here!').openPopup();
        });
    } else {
        alert('Geolocation not supported');
    }
}

function openBooking(societyName) {
    if (localStorage.getItem('userLoggedIn') !== 'true') {
        window.pendingBooking = societyName;
        showLoginModal();
        return;
    }
    proceedWithBooking(societyName);
}

function proceedWithBooking(societyName) {
    const society = societyName || window.pendingBooking;
    document.getElementById('bookingSociety').value = society;
    document.getElementById('bookingPanel').style.display = 'block';
    document.getElementById('bookingPanel').scrollIntoView({ behavior: 'smooth' });
    window.pendingBooking = null;
}

function closeBooking() {
    document.getElementById('bookingPanel').style.display = 'none';
}

function confirmBooking() {
    const society = document.getElementById('bookingSociety').value;
    const vehicle = document.getElementById('vehicleNumber').value;
    const duration = document.getElementById('duration').value;
    const slot = document.getElementById('slotSelect').value;
    const userPhone = localStorage.getItem('userPhone');

    if (!vehicle) {
        alert('Please enter vehicle number');
        return;
    }

    const otp = Math.floor(1000 + Math.random() * 9000);
    const bookingId = 'VES-' + Date.now();
    const timestamp = new Date().toLocaleString();

    const booking = {
        id: bookingId, society, vehicle, slot, duration,
        otp, phone: userPhone, timestamp, status: 'Active'
    };

    let bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');
    bookings.push(booking);
    localStorage.setItem('userBookings', JSON.stringify(bookings));

    document.getElementById('otpCode').textContent = otp;
    document.getElementById('bookingId').textContent = bookingId;
    document.getElementById('confSociety').textContent = society;
    document.getElementById('confSlot').textContent = slot;
    document.getElementById('confDuration').textContent = duration;
    document.getElementById('confVehicle').textContent = vehicle;

    document.getElementById('bookingPanel').style.display = 'none';
    document.getElementById('bookingConfirmation').style.display = 'block';
    document.getElementById('bookingConfirmation').scrollIntoView({ behavior: 'smooth' });
    updateHomeStats();
}

function closeConfirmation() {
    document.getElementById('bookingConfirmation').style.display = 'none';
    document.getElementById('vehicleNumber').value = '';
}

function loadBookingHistory() {
    const bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');
    const container = document.getElementById('bookingHistoryContainer');
    if (!container) return;

    if (bookings.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 2rem;">No bookings yet.</p>';
        return;
    }

    container.innerHTML = bookings.slice().reverse().map(b => `
        <div class="booking-history-card">
            <h4>🅿️ ${b.society}</h4>
            <div class="booking-details">
                <div class="booking-detail-item"><strong>ID</strong> ${b.id}</div>
                <div class="booking-detail-item"><strong>Vehicle</strong> ${b.vehicle}</div>
                <div class="booking-detail-item"><strong>Slot</strong> ${b.slot}</div>
                <div class="booking-detail-item"><strong>Duration</strong> ${b.duration}h</div>
                <div class="booking-detail-item"><strong>OTP</strong> ${b.otp}</div>
                <div class="booking-detail-item"><strong>Time</strong> ${b.timestamp}</div>
                <div class="booking-detail-item"><strong>Status</strong> <span class="status-badge status-${b.status.toLowerCase()}">${b.status}</span></div>
            </div>
        </div>
    `).join('');
}

function loginSecurity() {
    alert('✅ Security Login Successful!');
    showPage('security-dashboard');
    loadSecurityBookings();
}

function loginSociety() {
    alert('✅ Society Login Successful!');
    showPage('society-dashboard');
    updateSocietyStats();
}

function loginAdmin() {
    alert('✅ Admin Login Successful!');
    showPage('admin-dashboard');
    updateAdminStats();
    viewAllSocieties();
    viewAllBookings();
}

function loadSecurityBookings() {
    const bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');
    const container = document.getElementById('securityBookingsTable');
    if (!container) return;

    container.innerHTML = bookings.length === 0 ? 
        '<p style="text-align: center; padding: 2rem;">No bookings today</p>' :
        `<table><thead><tr><th>ID</th><th>Vehicle</th><th>Slot</th><th>Time</th><th>Status</th></tr></thead><tbody>
        ${bookings.slice(0, 10).map(b => `
            <tr><td>${b.id}</td><td>${b.vehicle}</td><td>${b.slot}</td><td>${b.timestamp.split(',')[1] || b.timestamp}</td>
            <td><span class="status-badge status-${b.status.toLowerCase()}">${b.status}</span></td></tr>
        `).join('')}</tbody></table>`;
}

function verifyEntry() {
    const otp = document.getElementById('entryOtp').value;
    if (otp) {
        alert('✅ Entry Verified!');
        document.getElementById('entryOtp').value = '';
    } else alert('Please enter OTP');
}

function markExit() {
    const vehicle = document.getElementById('exitVehicle').value;
    if (vehicle) {
        alert('✅ Exit marked for: ' + vehicle);
        document.getElementById('exitVehicle').value = '';
    } else alert('Please enter vehicle number');
}

function updateSocietyStats() {
    const societies = getSocieties();
    const total = societies.reduce((s, c) => s + c.slots, 0);
    const avail = societies.reduce((s, c) => s + c.available, 0);
    
    const t = document.getElementById('totalSlots');
    const a = document.getElementById('availableSlots');
    const o = document.getElementById('occupiedSlots');
    
    if (t) t.textContent = total;
    if (a) a.textContent = avail;
    if (o) o.textContent = total - avail;
}

function addNewSociety() {
    const name = document.getElementById('newSocietyName').value.trim();
    const lat = parseFloat(document.getElementById('newSocietyLat').value);
    const lng = parseFloat(document.getElementById('newSocietyLng').value);
    const slots = parseInt(document.getElementById('newSocietySlots').value);
    const available = parseInt(document.getElementById('newSocietyAvailable').value);
    const price = parseInt(document.getElementById('newSocietyPrice').value);

    if (!name || !lat || !lng || !slots || !available || !price) {
        alert('Please fill all fields');
        return;
    }

    const societies = getSocieties();
    societies.push({ name, lat, lng, slots, available, price });
    saveSocieties(societies);

    const msg = document.getElementById('societySuccessMessage');
    if (msg) {
        msg.style.display = 'block';
        setTimeout(() => msg.style.display = 'none', 5000);
    }

    ['newSocietyName', 'newSocietyLat', 'newSocietyLng', 'newSocietySlots', 'newSocietyAvailable', 'newSocietyPrice']
        .forEach(id => document.getElementById(id).value = '');

    if (map) refreshMapData();
    alert('✅ Society added! Check map.');
    updateHomeStats();
}

function updateAdminStats() {
    const societies = getSocieties();
    const users = JSON.parse(localStorage.getItem('vesumUsers') || '[]');
    const bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');

    const s = document.getElementById('adminTotalSocieties');
    const u = document.getElementById('adminTotalUsers');
    const b = document.getElementById('adminTotalBookings');
    const r = document.getElementById('adminRevenue');

    if (s) s.textContent = societies.length;
    if (u) u.textContent = users.length;
    if (b) b.textContent = bookings.length;
    if (r) r.textContent = bookings.length * 50;
}

function updateHomeStats() {
    const societies = getSocieties();
    const bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');
    const totalSlots = societies.reduce((s, c) => s + c.slots, 0);

    const hs = document.getElementById('homeSocieties');
    const hsl = document.getElementById('homeSlots');
    const hb = document.getElementById('homeBookings');

    if (hs) hs.textContent = societies.length + '+';
    if (hsl) hsl.textContent = totalSlots + '+';
    if (hb) hb.textContent = bookings.length + '+';
}

function refreshAdminData() {
    updateAdminStats();
    viewAllSocieties();
    viewAllBookings();
    alert('✅ Data refreshed!');
}

function viewAllSocieties() {
    const societies = getSocieties();
    const container = document.getElementById('adminSocietiesList');
    if (!container) return;

    container.innerHTML = societies.length === 0 ? 
        '<p style="text-align: center; padding: 2rem;">No societies</p>' :
        `<table><thead><tr><th>Name</th><th>Slots</th><th>Available</th><th>Price/hr</th><th>Location</th></tr></thead><tbody>
        ${societies.map(s => `<tr><td>${s.name}</td><td>${s.slots}</td><td>${s.available}</td><td>₹${s.price}</td><td>${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}</td></tr>`).join('')}
        </tbody></table>`;
}

function viewAllBookings() {
    const bookings = JSON.parse(localStorage.getItem('userBookings') || '[]');
    const container = document.getElementById('adminBookingsList');
    if (!container) return;

    container.innerHTML = bookings.length === 0 ?
        '<p style="text-align: center; padding: 2rem;">No bookings</p>' :
        `<table><thead><tr><th>ID</th><th>Society</th><th>Vehicle</th><th>Phone</th><th>Time</th><th>Status</th></tr></thead><tbody>
        ${bookings.map(b => `<tr><td>${b.id}</td><td>${b.society}</td><td>${b.vehicle}</td><td>${b.phone}</td><td>${b.timestamp}</td>
        <td><span class="status-badge status-${b.status.toLowerCase()}">${b.status}</span></td></tr>`).join('')}
        </tbody></table>`;
}

function deleteSociety() {
    const name = document.getElementById('deleteSocietyName').value.trim();
    if (!name) {
        alert('Please enter society name');
        return;
    }

    let societies = getSocieties();
    const len = societies.length;
    societies = societies.filter(s => s.name !== name);

    if (societies.length === len) {
        alert('❌ Society not found!');
        return;
    }

    saveSocieties(societies);
    alert('✅ Society removed!');
    document.getElementById('deleteSocietyName').value = '';
    viewAllSocieties();
    updateAdminStats();
    updateHomeStats();
    if (map) refreshMapData();
}