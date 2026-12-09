/* ==========================================================================
   RUANG RAYA STUDIO — Default Configuration, Designs, Packages & i18n Data
   Edit these defaults anytime, or manage everything live via the Admin Panel.
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

window.RayaStudio.DEFAULT_DATA = {
  settings: {
    studioName: "Ruang Raya Studio",
    tagline: "Minimalist Raya Portrait Space",
    seasonLabel: "Raya 2026 Bookings Open",
    whatsappNumber: "60123456789", // International format without '+' or spaces
    displayPhone: "+60 12-345 6789",
    email: "hello@ruangrayastudio.com",
    instagram: "@ruangrayastudio",
    instagramUrl: "https://instagram.com",
    address: "Unit 04-02, Jalan Kemuning, 40460 Shah Alam, Selangor",
    mapsUrl: "https://maps.google.com/?q=Shah+Alam+Selangor",
    operatingHours: "Daily, 9:00 AM – 9:30 PM",
    currency: "RM",
    depositPercent: 50,
    extraPaxFee: 15,
    includedPaxDefault: 6,
    bookingStartMonth: "", // Optional "YYYY-MM" e.g. "2026-03" (empty = no start limit)
    bookingEndMonth: "",   // Optional "YYYY-MM" e.g. "2026-04" (empty = no end limit)
    adminPasscode: "raya2026",
    timeSlots: [
      "09:00",
      "10:00",
      "11:00",
      "12:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "18:00",
      "20:00",
      "21:00"
    ]
  },

  designs: [
    {
      id: "design-1",
      code: "SET 01",
      name: "Seri Klasik",
      subtitle: "Modern Heritage Arch",
      description:
        "Warm travertine limewash walls framed by a sculpted heritage arch, natural teak seating, woven rattan accents, and diffused morning-like studio light. Crafted for timeless family portraits and classic Baju Melayu or Kebaya silhouettes.",
      descriptionBm:
        "Dinding plaster travertine hangat dengan gerbang klasik moden, kerusi kayu jati, sentuhan rotan semula jadi, dan pencahayaan lembut. Direka khas untuk potret keluarga malar segar serta gaya Baju Melayu dan Kebaya klasik.",
      capacity: "Up to 8 pax",
      dimensions: "4.5m × 5.0m",
      lighting: "Warm Diffused Daylight",
      vibeTags: ["Heritage Arch", "Warm Travertine", "Family Friendly", "Timeless"],
      palette: ["#EAE1D2", "#C9B496", "#6D553D", "#1C2E26"],
      placeholderStyle: "arch",
      // To attach local images later without using Admin Panel, place files in /assets/
      // and set e.g. coverImage: "assets/design-1.jpg"
      coverImage: "",
      gallery: [],
      surcharge: 0,
      active: true
    },
    {
      id: "design-2",
      code: "SET 02",
      name: "Nusa Minimal",
      subtitle: "Contemporary Warm Loft",
      description:
        "An airy, gallery-inspired composition featuring soft sage-alabaster drapery, sculptural stone plinths, minimalist botanical styling, and directional golden-hour lighting. Ideal for modern couples, small families, and editorial Raya looks.",
      descriptionBm:
        "Ruang moden ala galeri dengan langsir linen lembut rona sage-alabaster, arca batu minimalis, gubahan botani ringkas dan cahaya keemasan. Sesuai untuk pasangan, keluarga kecil dan potret Raya bergaya editorial.",
      capacity: "Up to 6 pax",
      dimensions: "4.0m × 4.5m",
      lighting: "Golden Hour Editorial",
      vibeTags: ["Sheer Drapery", "Sage & Linen", "Editorial Glow", "Minimalist"],
      palette: ["#E4E7E1", "#BFC8BC", "#8E9685", "#B89356"],
      placeholderStyle: "loft",
      coverImage: "",
      gallery: [],
      surcharge: 0,
      active: true
    }
  ],

  packages: [
    {
      id: "pkg-intimate",
      name: "Intimate Raya",
      nameBm: "Raya Intim",
      duration: "30 mins",
      price: 169,
      maxPax: 4,
      editedPhotos: "12 edited high-res photos",
      popular: false,
      features: [
        "1 studio design set of your choice",
        "30-minute guided portrait session",
        "12 colour-graded high-res digital photos",
        "All softcopies via private online gallery",
        "48-hour express delivery"
      ]
    },
    {
      id: "pkg-family",
      name: "Family Raya",
      nameBm: "Raya Keluarga",
      duration: "45 mins",
      price: 249,
      maxPax: 6,
      editedPhotos: "25 edited high-res photos",
      popular: true,
      features: [
        "1 studio design set (upgrade to both +RM60)",
        "45-minute relaxed family session",
        "25 colour-graded high-res digital photos",
        "All unedited softcopies included",
        "Complimentary 2× 5R fine-art prints",
        "48-hour private online gallery"
      ]
    },
    {
      id: "pkg-grand",
      name: "Grand Raya Suite",
      nameBm: "Raya Eksklusif",
      duration: "60 mins",
      price: 369,
      maxPax: 10,
      editedPhotos: "40 edited high-res photos",
      popular: false,
      features: [
        "Access to BOTH studio designs (Set 01 & Set 02)",
        "60-minute full portrait & candid session",
        "40 colour-graded high-res digital photos",
        "All unedited softcopies included",
        "1× Framed 8R signature Raya print",
        "Priority 24-hour gallery delivery"
      ]
    }
  ],

  addons: [
    {
      id: "addon-both-sets",
      name: "Add Second Studio Set",
      price: 60,
      desc: "Shoot in both Seri Klasik & Nusa Minimal"
    },
    {
      id: "addon-rush",
      name: "24h Express Gallery",
      price: 45,
      desc: "Receive all edited photos within 24 hours"
    },
    {
      id: "addon-frame",
      name: "Framed 8R Fine-Art Print",
      price: 75,
      desc: "Minimalist oak frame with museum matte paper"
    },
    {
      id: "addon-extra-time",
      name: "Extra 15 Minutes",
      price: 50,
      desc: "Additional time for outfit change or extra poses"
    }
  ],

  blockedDates: [],

  bookings: [
    {
      id: "RAYA-2026-1042",
      customerName: "Aisyah Humaira",
      phone: "60192837465",
      email: "aisyah.h@example.com",
      designId: "design-1",
      packageId: "pkg-family",
      date: "", // Populated dynamically relative to today on first init
      timeSlot: "11:00",
      pax: 5,
      addons: ["addon-frame"],
      notes: "Theme colour: sage green & cream. 2 kids under 5.",
      totalPrice: 324,
      depositAmount: 162,
      paymentStatus: "Deposit Paid",
      status: "Confirmed",
      createdAt: ""
    },
    {
      id: "RAYA-2026-1043",
      customerName: "Farhan & Nadia",
      phone: "60134567891",
      email: "farhan.studio@example.com",
      designId: "design-2",
      packageId: "pkg-intimate",
      date: "",
      timeSlot: "15:00",
      pax: 2,
      addons: ["addon-rush"],
      notes: "Couple Raya portrait, minimalist poses.",
      totalPrice: 214,
      depositAmount: 107,
      paymentStatus: "Unpaid",
      status: "Pending",
      createdAt: ""
    },
    {
      id: "RAYA-2026-1044",
      customerName: "Keluarga Hj. Zulkifli",
      phone: "60178891234",
      email: "zulkifli.fam@example.com",
      designId: "both",
      packageId: "pkg-grand",
      date: "",
      timeSlot: "16:00",
      pax: 9,
      addons: [],
      notes: "3 generations family portrait. Needs seating for grandparents.",
      totalPrice: 369,
      depositAmount: 185,
      paymentStatus: "Paid in Full",
      status: "Confirmed",
      createdAt: ""
    }
  ],

  faqs: [
    {
      q: "How do I confirm my Raya studio slot?",
      qBm: "Bagaimana cara mengesahkan slot studio Raya saya?",
      a: "Reserve your preferred design, date, and time directly on this page. After submitting, click 'Send via WhatsApp' to forward your booking reference. A 50% booking deposit secures your slot.",
      aBm: "Pilih rekaan, tarikh dan masa pilihan anda di laman ini. Selepas menghantar borang, tekan 'Hantar melalui WhatsApp' dengan nombor rujukan anda. Deposit 50% diperlukan untuk mengesahkan slot."
    },
    {
      q: "Can we shoot in both studio designs?",
      qBm: "Bolehkah kami bergambar di kedua-dua rekaan studio?",
      a: "Yes! Our Grand Raya Suite includes access to both Set 01 (Seri Klasik) and Set 02 (Nusa Minimal). You can also add the second set as an add-on to any other package.",
      aBm: "Ya! Pakej Raya Eksklusif merangkumi kedua-dua Set 01 (Seri Klasik) dan Set 02 (Nusa Minimal). Anda juga boleh memilih tambahan set kedua untuk pakej lain."
    },
    {
      q: "What if we are running late or need to reschedule?",
      qBm: "Bagaimana jika kami lewat atau perlu menukar tarikh?",
      a: "Please arrive 10 minutes early so you can settle in calmly. Rescheduling is complimentary up to 48 hours before your appointment, subject to available slots.",
      aBm: "Sila tiba 10 minit lebih awal untuk bersiap dengan selesa. Penjadualan semula adalah percuma sehingga 48 jam sebelum sesi, tertakluk kepada kekosongan slot."
    },
    {
      q: "Are changing room, steamer, and parking available?",
      qBm: "Adakah bilik persalinan, pengukus baju dan parkir disediakan?",
      a: "Yes, our studio provides a private air-conditioned dressing area, garment steamer, full-length mirror, prayer space (surau), and convenient ground-level parking right outside.",
      aBm: "Ya, studio kami menyediakan ruang persalinan berhawa dingin, pengukus pakaian, cermin penuh, ruang solat dan parkir mudah betul-betul di hadapan studio."
    }
  ]
};

window.RayaStudio.TRANSLATIONS = {
  en: {
    navDesigns: "Studio Sets",
    navPackages: "Packages",
    navBooking: "Book Now",
    navFaq: "FAQ",
    navContact: "Contact",
    navTrack: "Check Booking",
    navAdmin: "Admin",
    heroTitle: "Timeless Raya portraits, crafted in calm light.",
    heroSubtitle:
      "Two thoughtfully curated minimalist studio designs for families, couples, and loved ones. Reserve your preferred set online in under a minute or chat with us directly on WhatsApp.",
    heroBookBtn: "Reserve Your Slot",
    heroWhatsappBtn: "WhatsApp Studio",
    statSets: "Curated Designs",
    statDelivery: "Gallery Delivery",
    statInstant: "Live Slot Lock",
    designsEyebrow: "THE STUDIO SETS",
    designsHeading: "Two minimalist designs, one serene space.",
    designsSub:
      "Each set is styled with restrained textures and warm lighting so your Raya attire and expressions remain the focal point.",
    photoComingSoon: "Photo Coming Soon",
    photoPlaceholderNote: "Studio preview image will be attached here",
    bookThisSet: "Book This Set",
    viewDetails: "View Details",
    packagesEyebrow: "TRANSPARENT RATES",
    packagesHeading: "Simple packages, zero hidden fees.",
    packagesSub:
      "Every session includes guided posing, full studio amenities, and carefully colour-graded portraits.",
    selectPackage: "Select Package",
    mostPopular: "Most Popular",
    bookingEyebrow: "ONLINE RESERVATION",
    bookingHeading: "Reserve your Raya session.",
    bookingSub:
      "Pick your studio design, date, and available time slot. Live availability prevents double bookings.",
    step1Title: "1. Choose Studio Design",
    step2Title: "2. Select Package",
    step3Title: "3. Date & Time Slot",
    step4Title: "4. Your Details & Add-ons",
    summaryTitle: "Booking Summary",
    confirmBookingBtn: "Confirm Reservation",
    whatsappDirectBtn: "Or Ask via WhatsApp",
    processEyebrow: "HOW IT WORKS",
    processHeading: "Effortless from booking to gallery.",
    faqEyebrow: "GOOD TO KNOW",
    faqHeading: "Frequently asked questions.",
    contactEyebrow: "CONCIERGE & LOCATION",
    contactHeading: "Have a special request? Chat with us.",
    contactSub:
      "Planning a large extended-family shoot, custom props, or private studio hire? Send us a quick message on WhatsApp.",
    chatWhatsappNow: "Chat on WhatsApp",
    footerRights: "All rights reserved."
  },
  bm: {
    navDesigns: "Rekaan Studio",
    navPackages: "Pakej",
    navBooking: "Tempah",
    navFaq: "Soalan Lazim",
    navContact: "Hubungi",
    navTrack: "Semak Tempahan",
    navAdmin: "Admin",
    heroTitle: "Potret Raya malar segar dalam ruang tenang.",
    heroSubtitle:
      "Dua rekaan studio minimalis yang disusun rapi untuk keluarga, pasangan dan insan tersayang. Tempah slot anda dalam talian atau hubungi kami terus di WhatsApp.",
    heroBookBtn: "Tempah Slot Anda",
    heroWhatsappBtn: "WhatsApp Studio",
    statSets: "Rekaan Eksklusif",
    statDelivery: "Penghantaran Galeri",
    statInstant: "Kunci Slot Segera",
    designsEyebrow: "REKAAN STUDIO",
    designsHeading: "Dua rekaan minimalis, satu ruang damai.",
    designsSub:
      "Setiap set digayakan dengan tekstur hangat dan pencahayaan semula jadi agar busana Raya dan emosi anda menjadi tumpuan utama.",
    photoComingSoon: "Gambar Akan Datang",
    photoPlaceholderNote: "Foto ruang studio akan dimuat naik di sini",
    bookThisSet: "Tempah Set Ini",
    viewDetails: "Lihat Perincian",
    packagesEyebrow: "KADAR TELUS",
    packagesHeading: "Pakej ringkas tanpa caj tersembunyi.",
    packagesSub:
      "Setiap sesi termasuk bimbingan gaya, kemudahan studio lengkap dan suntingan warna profesional.",
    selectPackage: "Pilih Pakej",
    mostPopular: "Paling Popular",
    bookingEyebrow: "TEMPAHAN DALAM TALIAN",
    bookingHeading: "Tempah sesi Raya anda.",
    bookingSub:
      "Pilih rekaan studio, tarikh dan masa yang tersedia. Sistem kekosongan langsung mengelakkan pertindihan tempahan.",
    step1Title: "1. Pilih Rekaan Studio",
    step2Title: "2. Pilih Pakej",
    step3Title: "3. Tarikh & Slot Masa",
    step4Title: "4. Maklumat Anda & Tambahan",
    summaryTitle: "Ringkasan Tempahan",
    confirmBookingBtn: "Sahkan Tempahan",
    whatsappDirectBtn: "Atau Tanya di WhatsApp",
    processEyebrow: "CARA TEMPAHAN",
    processHeading: "Mudah dari tempahan hingga galeri siap.",
    faqEyebrow: "INFO PENTING",
    faqHeading: "Soalan lazim.",
    contactEyebrow: "LOKASI & BANTUAN",
    contactHeading: "Ada permintaan khas? Hubungi kami.",
    contactSub:
      "Merancang sesi keluarga besar, prop khas atau sewaan peribadi? Hantar mesej ringkas kepada kami melalui WhatsApp.",
    chatWhatsappNow: "Mesej di WhatsApp",
    footerRights: "Hak cipta terpelihara."
  }
};
