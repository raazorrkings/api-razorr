const express = require('express');
const cors = require('cors');
const fs = require('fs');
const axios = require('axios'); // Untuk kirim ke Discord
const app = express();
const PORT = process.env.PORT || 3000;

// GANTI URL INI DENGAN WEBHOOK DISCORD ANDA
const DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN";

app.use(cors());
app.use(express.json());

// Load database lisensi
let licenseData = require('./licenses.json');

// Fungsi reload database agar tidak perlu restart server jika edit file JSON
function reloadLicenses() {
    try {
        // Hapus cache require agar data terupdate
        delete require.cache[require.resolve('./licenses.json')];
        licenseData = require('./licenses.json');
    } catch (err) {
        console.error("Gagal reload licenses:", err);
    }
}

// === ENDPOINT 1: VERIFIKASI ===
app.get('/verify/:userId', (req, res) => {
    reloadLicenses();
    const userId = parseInt(req.params.userId);
    
    // Cek apakah ID ada di dalam list
    const isLicensed = licenseData.allowed_users.includes(userId);

    console.log(`[VERIFY] User: ${userId} | Status: ${isLicensed ? 'GRANTED' : 'DENIED'}`);

    res.json({
        licensed: isLicensed,
        userId: userId
    });
});

// === ENDPOINT 2: LAPOR PELANGGARAN ===
app.post('/report-violation', async (req, res) => {
    const data = req.body;
    
    console.log("[VIOLATION REPORT]", data);

    // Kirim notifikasi ke Discord
    if (DISCORD_WEBHOOK_URL && DISCORD_WEBHOOK_URL.startsWith("http")) {
        try {
            await axios.post(DISCORD_WEBHOOK_URL, {
                username: "Nexum Anti-Piracy",
                embeds: [{
                    title: "🚨 DETEKSI PEMBAJAKAN SKRIP",
                    color: 15548997, // Warna Merah
                    fields: [
                        { name: "Pelaku (ID)", value: `[${data.gameOwnerId}](https://www.roblox.com/users/${data.gameOwnerId}/profile)`, inline: true },
                        { name: "Tipe Owner", value: `${data.ownerType}`, inline: true },
                        { name: "Nama Game", value: `${data.gameName}`, inline: false },
                        { name: "Place ID", value: `${data.placeId}`, inline: true },
                        { name: "Link Game", value: `[Buka Game](https://www.roblox.com/games/${data.placeId})`, inline: true }
                    ],
                    footer: { text: "Nexum License System" },
                    timestamp: new Date()
                }]
            });
        } catch (err) {
            console.error("Gagal kirim ke Discord:", err.message);
        }
    }

    res.json({ success: true });
});

app.get('/', (req, res) => {
    res.send('Nexum License API is Online!');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
