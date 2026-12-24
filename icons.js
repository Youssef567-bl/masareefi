/* أيقونات مرسومة مخصوص: مربع ملون + رسمة كريمي ولمسة دهبي */
(function () {
  'use strict';
  const W = '#FFF8EA', G = '#FFC857', D = '#17302D';
  const S = {
    // كوباية شاي بالنعناع
    food: ['#C4472F', `<path d="M12 13h16l-2 19a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z" fill="${W}"/><path d="M12.800 19h14.400l-1.400 12.500a1 1 0 0 1-1 .9h-9.600a1 1 0 0 1-1-.9z" fill="#8E2A17"/><path d="M20 13c-1-5 2-8 7-8 0 5-2 8-7 8z" fill="#7BC47F"/><path d="M20 13c0-4-2-6-6-6 0 4 2 6 6 6z" fill="#A5DBA0"/>`],
    // توكتوك
    transport: ['#1F6FB2', `<path d="M7 27V16c0-4 3-6 7-6h8c4 0 7 3 9 8l2 5v4z" fill="${W}"/><path d="M7 16c0-4 3-6 7-6h8c3 0 5 1.500 6.500 4H7z" fill="${G}"/><path d="M11 17h7v6h-7zM21 17h7l2 6h-9z" fill="#1F6FB2"/><circle cx="13" cy="28" r="4" fill="${D}"/><circle cx="28" cy="28" r="4" fill="${D}"/><circle cx="13" cy="28" r="1.500" fill="${W}"/><circle cx="28" cy="28" r="1.500" fill="${W}"/>`],
    // عمارة بالليل وشباك منور
    home: ['#4B4FA6', `<path d="M9 12h13v22H9z" fill="${W}"/><path d="M22 19h9v15h-9z" fill="#C9CBF0"/><path d="M12 16h3v3h-3zM17 21h3v3h-3zM12 26h3v3h-3zM25 23h3v3h-3z" fill="#4B4FA6"/><path d="M17 16h3v3h-3zM12 21h3v3h-3z" fill="${G}"/><circle cx="29" cy="10" r="3.500" fill="${G}"/>`],
    // شاشة ولفة تجديد
    subs: ['#7A3E9D', `<rect x="6" y="10" width="28" height="18" rx="3" fill="${W}"/><path d="M17 15l8 4-8 4z" fill="#7A3E9D"/><path d="M15 31h10" stroke="${W}" stroke-width="2.500" stroke-linecap="round"/><circle cx="32" cy="11" r="5" fill="${G}"/><path d="M29.800 11h4.400M32 8.800v4.400" stroke="${D}" stroke-width="1.600" stroke-linecap="round"/>`],
    // كلاكيت
    work: ['#24343A', `<rect x="7" y="17" width="26" height="16" rx="2.500" fill="${W}"/><path d="M7 15.500L31 8l1.300 4.200L8.300 19.500z" fill="${G}"/><path d="M13 13.700l4 3M20 11.500l4 3M26.500 9.500l4 3" stroke="${D}" stroke-width="2.400"/><circle cx="20" cy="25" r="4" fill="#C4472F"/>`],
    // تيشيرت بجيب
    clothes: ['#C2447A', `<path d="M14 8l-9 5 3 7 4-2v15h16V18l4 2 3-7-9-5c-1 3-3 4-6 4s-5-1-6-4z" fill="${W}"/><path d="M22 19h4v5h-4z" fill="${G}"/>`],
    // برشامة
    health: ['#0C7F72', `<g transform="rotate(-42 20 20)"><rect x="6" y="13.500" width="28" height="13" rx="6.500" fill="${W}"/><path d="M20 13.500h7.500a6.500 6.500 0 0 1 0 13H20z" fill="${G}"/></g><path d="M31 6v7M27.500 9.500h7" stroke="${W}" stroke-width="2.600" stroke-linecap="round"/>`],
    // دراع بلايستيشن
    fun: ['#2B7A3F', `<path d="M12 12h16c5 0 7 6 7 13 0 5-5 6-8 1l-1-2H14l-1 2c-3 5-8 4-8-1 0-7 2-13 7-13z" fill="${W}"/><path d="M13.500 15v6M10.500 18h6" stroke="#2B7A3F" stroke-width="2.400" stroke-linecap="round"/><circle cx="25" cy="19.500" r="1.900" fill="${G}"/><circle cx="28.500" cy="16" r="1.900" fill="#C4472F"/>`],
    // هدية
    family: ['#B2563A', `<rect x="8" y="19" width="24" height="15" rx="2" fill="${W}"/><rect x="6" y="13" width="28" height="7" rx="2" fill="#FFE3C4"/><path d="M18 13h4v21h-4z" fill="${G}"/><path d="M20 13c-7 0-9-7-4-7 3 0 4 4 4 7zM20 13c7 0 9-7 4-7-3 0-4 4-4 7z" fill="${G}"/>`],
    // كرتونة مفتوحة
    other: ['#6B6355', `<path d="M8 18h24v14a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="${W}"/><path d="M8 18l-4-6 13 0 3 6zM32 18l4-6-13 0-3 6z" fill="${G}"/><path d="M17 24h6" stroke="#6B6355" stroke-width="2.400" stroke-linecap="round"/>`],
    // كاميرا فيديو ودهب
    client: ['#0A6B65', `<rect x="5" y="14" width="20" height="16" rx="3" fill="${W}"/><path d="M26 20l9-5v14l-9-5z" fill="${W}"/><circle cx="15" cy="22" r="5" fill="${G}"/><path d="M15 19.500v5" stroke="${D}" stroke-width="1.800" stroke-linecap="round"/>`],
    // ظرف المرتب
    salary: ['#33669A', `<rect x="11" y="6" width="18" height="16" rx="2" fill="#9BD3A5"/><circle cx="20" cy="12" r="3" fill="#33669A"/><path d="M6 16l14 9 14-9v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="${W}"/><circle cx="20" cy="26" r="3" fill="${G}"/>`],
    // زرعة بتطلع فلوس
    otherin: ['#3D7F35', `<path d="M12 25h16l-2 9H14z" fill="${W}"/><path d="M20 25V13" stroke="${W}" stroke-width="2.400"/><path d="M20 20c-6 0-8-3-8-7 5 0 8 2 8 7z" fill="#A5DBA0"/><circle cx="24" cy="10" r="5.500" fill="${G}"/><path d="M24 7.500v5" stroke="${D}" stroke-width="1.800" stroke-linecap="round"/>`],
    // بند خاص
    tag: ['#8A5A12', `<path d="M8 10h12l14 13-10 11L8 20z" fill="${W}"/><circle cx="14" cy="15.500" r="2.600" fill="${G}"/>`]
  };
  window.catIcon = id => {
    const s = S[id] || S.tag;
    return `<svg class="ci" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="${s[0]}"/>${s[1]}</svg>`;
  };
})();
