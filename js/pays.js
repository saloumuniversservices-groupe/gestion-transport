/* Gestion Transport Pro — pays, indicatifs, monnaies et exemples.
   Mêmes listes que l'application Android (Countries.java et Afrique.java) : les deux changent ensemble. */
(function () {
  'use strict';
  /* code ISO, indicatif, langue, nom FR, nom EN, nom PT, nom AR */
  var ALL = [
  ["SN", "221", "fr", "Sénégal", "Senegal", "Senegal", "السنغال"],
  ["ML", "223", "fr", "Mali", "Mali", "Mali", "مالي"],
  ["GN", "224", "fr", "Guinée", "Guinea", "Guiné", "غينيا"],
  ["CI", "225", "fr", "Côte d'Ivoire", "Ivory Coast", "Costa do Marfim", "ساحل العاج"],
  ["BF", "226", "fr", "Burkina Faso", "Burkina Faso", "Burquina Faso", "بوركينا فاسو"],
  ["NE", "227", "fr", "Niger", "Niger", "Níger", "النيجر"],
  ["TG", "228", "fr", "Togo", "Togo", "Togo", "توغو"],
  ["BJ", "229", "fr", "Bénin", "Benin", "Benim", "بنين"],
  ["MR", "222", "fr", "Mauritanie", "Mauritania", "Mauritânia", "موريتانيا"],
  ["GM", "220", "en", "Gambie", "Gambia", "Gâmbia", "غامبيا"],
  ["GW", "245", "pt", "Guinée-Bissau", "Guinea-Bissau", "Guiné-Bissau", "غينيا بيساو"],
  ["CV", "238", "pt", "Cap-Vert", "Cape Verde", "Cabo Verde", "الرأس الأخضر"],
  ["GH", "233", "en", "Ghana", "Ghana", "Gana", "غانا"],
  ["NG", "234", "en", "Nigeria", "Nigeria", "Nigéria", "نيجيريا"],
  ["LR", "231", "en", "Liberia", "Liberia", "Libéria", "ليبيريا"],
  ["SL", "232", "en", "Sierra Leone", "Sierra Leone", "Serra Leoa", "سيراليون"],
  ["CM", "237", "fr", "Cameroun", "Cameroon", "Camarões", "الكاميرون"],
  ["TD", "235", "fr", "Tchad", "Chad", "Chade", "تشاد"],
  ["CF", "236", "fr", "Centrafrique", "Central African Republic", "República Centro-Africana", "أفريقيا الوسطى"],
  ["GA", "241", "fr", "Gabon", "Gabon", "Gabão", "الغابون"],
  ["CG", "242", "fr", "Congo", "Congo", "Congo", "الكونغو"],
  ["CD", "243", "fr", "RD Congo", "DR Congo", "RD Congo", "الكونغو الديمقراطية"],
  ["MA", "212", "fr", "Maroc", "Morocco", "Marrocos", "المغرب"],
  ["DZ", "213", "fr", "Algérie", "Algeria", "Argélia", "الجزائر"],
  ["TN", "216", "fr", "Tunisie", "Tunisia", "Tunísia", "تونس"],
  ["AO", "244", "pt", "Angola", "Angola", "Angola", "أنغولا"],
  ["MZ", "258", "pt", "Mozambique", "Mozambique", "Moçambique", "موزمبيق"],
  ["ST", "239", "pt", "São Tomé-et-Principe", "São Tomé and Príncipe", "São Tomé e Príncipe", "ساو تومي وبرينسيب"],
  ["KE", "254", "en", "Kenya", "Kenya", "Quénia", "كينيا"],
  ["ZA", "27", "en", "Afrique du Sud", "South Africa", "África do Sul", "جنوب أفريقيا"],
  ["GQ", "240", "es", "Guinée équatoriale", "Equatorial Guinea", "Guiné Equatorial", "غينيا الاستوائية"],
  ["ET", "251", "en", "Éthiopie", "Ethiopia", "Etiópia", "إثيوبيا"],
  ["ER", "291", "en", "Érythrée", "Eritrea", "Eritreia", "إريتريا"],
  ["DJ", "253", "fr", "Djibouti", "Djibouti", "Djibuti", "جيبوتي"],
  ["SO", "252", "ar", "Somalie", "Somalia", "Somália", "الصومال"],
  ["UG", "256", "en", "Ouganda", "Uganda", "Uganda", "أوغندا"],
  ["TZ", "255", "en", "Tanzanie", "Tanzania", "Tanzânia", "تنزانيا"],
  ["RW", "250", "en", "Rwanda", "Rwanda", "Ruanda", "رواندا"],
  ["BI", "257", "fr", "Burundi", "Burundi", "Burundi", "بوروندي"],
  ["SS", "211", "en", "Soudan du Sud", "South Sudan", "Sudão do Sul", "جنوب السودان"],
  ["MG", "261", "fr", "Madagascar", "Madagascar", "Madagáscar", "مدغشقر"],
  ["MU", "230", "en", "Maurice", "Mauritius", "Maurícia", "موريشيوس"],
  ["SC", "248", "en", "Seychelles", "Seychelles", "Seicheles", "سيشل"],
  ["KM", "269", "fr", "Comores", "Comoros", "Comores", "جزر القمر"],
  ["NA", "264", "en", "Namibie", "Namibia", "Namíbia", "ناميبيا"],
  ["BW", "267", "en", "Botswana", "Botswana", "Botsuana", "بوتسوانا"],
  ["ZW", "263", "en", "Zimbabwe", "Zimbabwe", "Zimbabué", "زيمبابوي"],
  ["ZM", "260", "en", "Zambie", "Zambia", "Zâmbia", "زامبيا"],
  ["MW", "265", "en", "Malawi", "Malawi", "Malawi", "مالاوي"],
  ["SZ", "268", "en", "Eswatini", "Eswatini", "Essuatíni", "إسواتيني"],
  ["LS", "266", "en", "Lesotho", "Lesotho", "Lesoto", "ليسوتو"],
  ["ES", "34", "es", "Espagne", "Spain", "Espanha", "إسبانيا"],
  ["FR", "33", "fr", "France", "France", "França", "فرنسا"],
  ["BE", "32", "fr", "Belgique", "Belgium", "Bélgica", "بلجيكا"],
  ["CH", "41", "fr", "Suisse", "Switzerland", "Suíça", "سويسرا"],
  ["PT", "351", "pt", "Portugal", "Portugal", "Portugal", "البرتغال"],
  ["BR", "55", "pt", "Brésil", "Brazil", "Brasil", "البرازيل"],
  ["GB", "44", "en", "Royaume-Uni", "United Kingdom", "Reino Unido", "المملكة المتحدة"],
  ["US", "1", "en", "États-Unis", "United States", "Estados Unidos", "الولايات المتحدة"],
  ["AE", "971", "en", "Émirats arabes unis", "United Arab Emirates", "Emirados Árabes Unidos", "الإمارات"],
  ["CN", "86", "en", "Chine", "China", "China", "الصين"],
  ["TR", "90", "en", "Turquie", "Turkey", "Turquia", "تركيا"],
  ["SA", "966", "ar", "Arabie saoudite", "Saudi Arabia", "Arábia Saudita", "السعودية"],
  ["EG", "20", "ar", "Égypte", "Egypt", "Egito", "مصر"],
  ["QA", "974", "ar", "Qatar", "Qatar", "Catar", "قطر"],
  ["LY", "218", "ar", "Libye", "Libya", "Líbia", "ليبيا"],
  ["SD", "249", "ar", "Soudan", "Sudan", "Sudão", "السودان"]
];
  var ES = {};
  [
  ["SN", "Senegal"],
  ["ML", "Malí"],
  ["GN", "Guinea"],
  ["CI", "Costa de Marfil"],
  ["BF", "Burkina Faso"],
  ["NE", "Níger"],
  ["TG", "Togo"],
  ["BJ", "Benín"],
  ["MR", "Mauritania"],
  ["GM", "Gambia"],
  ["GW", "Guinea-Bisáu"],
  ["CV", "Cabo Verde"],
  ["GH", "Ghana"],
  ["NG", "Nigeria"],
  ["LR", "Liberia"],
  ["SL", "Sierra Leona"],
  ["CM", "Camerún"],
  ["TD", "Chad"],
  ["CF", "República Centroafricana"],
  ["GA", "Gabón"],
  ["CG", "Congo"],
  ["CD", "RD del Congo"],
  ["MA", "Marruecos"],
  ["DZ", "Argelia"],
  ["TN", "Túnez"],
  ["AO", "Angola"],
  ["MZ", "Mozambique"],
  ["ST", "Santo Tomé y Príncipe"],
  ["KE", "Kenia"],
  ["ZA", "Sudáfrica"],
  ["GQ", "Guinea Ecuatorial"],
  ["ET", "Etiopía"],
  ["ER", "Eritrea"],
  ["DJ", "Yibuti"],
  ["SO", "Somalia"],
  ["UG", "Uganda"],
  ["TZ", "Tanzania"],
  ["RW", "Ruanda"],
  ["BI", "Burundi"],
  ["SS", "Sudán del Sur"],
  ["MG", "Madagascar"],
  ["MU", "Mauricio"],
  ["SC", "Seychelles"],
  ["KM", "Comoras"],
  ["NA", "Namibia"],
  ["BW", "Botsuana"],
  ["ZW", "Zimbabue"],
  ["ZM", "Zambia"],
  ["MW", "Malaui"],
  ["SZ", "Esuatini"],
  ["LS", "Lesoto"],
  ["FR", "Francia"],
  ["BE", "Bélgica"],
  ["CH", "Suiza"],
  ["PT", "Portugal"],
  ["BR", "Brasil"],
  ["GB", "Reino Unido"],
  ["US", "Estados Unidos"],
  ["AE", "Emiratos Árabes Unidos"],
  ["CN", "China"],
  ["TR", "Turquía"],
  ["SA", "Arabia Saudí"],
  ["EG", "Egipto"],
  ["QA", "Catar"],
  ["LY", "Libia"],
  ["SD", "Sudán"],
  ["ES", "España"],
  ["IT", "Italia"],
  ["DE", "Alemania"],
  ["CA", "Canadá"],
  ["IN", "India"],
  ["LB", "Líbano"]
].forEach(function (e) { ES[e[0]] = e[1]; });
  /* Les 54 pays d'Afrique : nom FR, ISO, indicatif, langue, EN, PT, AR, région, monnaie, monnaie en lettres, unités pour 1 euro,
     décimales, prix du gasoil, ville, destination, étape, station, quartier, téléphone, plaque, chauffeur, employé, réceptionnaire, paiements mobiles */
  var AF = [
  ["Sénégal", "SN", "221", "fr", "Senegal", "Senegal", "السنغال", "Ouest", "FCFA", "francs CFA", "655.957", "0", "755", "", "", "", "", "", "", "", "", "", "", "Wave, Orange Money, Mixx by Yas"],
  ["Mali", "ML", "223", "fr", "Mali", "Mali", "مالي", "Ouest", "FCFA", "francs CFA", "655.957", "0", "940", "", "", "", "", "", "", "", "", "", "", ""],
  ["Côte d'Ivoire", "CI", "225", "fr", "Ivory Coast", "Costa do Marfim", "ساحل العاج", "Ouest", "FCFA", "francs CFA", "655.957", "0", "700", "", "", "", "", "", "", "", "", "", "", ""],
  ["Burkina Faso", "BF", "226", "fr", "Burkina Faso", "Burquina Faso", "بوركينا فاسو", "Ouest", "FCFA", "francs CFA", "655.957", "0", "750", "", "", "", "", "", "", "", "", "", "", ""],
  ["Niger", "NE", "227", "fr", "Niger", "Níger", "النيجر", "Ouest", "FCFA", "francs CFA", "655.957", "0", "618", "", "", "", "", "", "", "", "", "", "", ""],
  ["Togo", "TG", "228", "fr", "Togo", "Togo", "توغو", "Ouest", "FCFA", "francs CFA", "655.957", "0", "750", "", "", "", "", "", "", "", "", "", "", ""],
  ["Bénin", "BJ", "229", "fr", "Benin", "Benim", "بنين", "Ouest", "FCFA", "francs CFA", "655.957", "0", "750", "", "", "", "", "", "", "", "", "", "", ""],
  ["Guinée-Bissau", "GW", "245", "pt", "Guinea-Bissau", "Guiné-Bissau", "غينيا بيساو", "Ouest", "FCFA", "francs CFA", "655.957", "0", "898", "", "", "", "", "", "", "", "", "", "", ""],
  ["Guinée", "GN", "224", "fr", "Guinea", "Guiné", "غينيا", "Ouest", "GNF", "francs guinéens", "10000", "0", "12000", "", "", "", "", "", "", "", "", "", "", ""],
  ["Gambie", "GM", "220", "en", "Gambia", "Gâmbia", "غامبيا", "Ouest", "GMD", "dalasis", "85", "0", "120", "", "", "", "", "", "", "", "", "", "", ""],
  ["Mauritanie", "MR", "222", "fr", "Mauritania", "Mauritânia", "موريتانيا", "Ouest", "MRU", "ouguiyas", "46", "0", "56", "", "", "", "", "", "", "", "", "", "", ""],
  ["Cap-Vert", "CV", "238", "pt", "Cape Verde", "Cabo Verde", "الرأس الأخضر", "Ouest", "CVE", "escudos", "110.265", "1", "185.80", "Praia", "Assomada", "São Domingos", "Enacol Achada Santo António", "Achada Santo António", "991 23 45", "ST-12-AB", "João Tavares", "Carlos Semedo", "Maria Varela", "Vinti4"],
  ["Ghana", "GH", "233", "en", "Ghana", "Gana", "غانا", "Ouest", "GHS", "cedis", "13", "1", "18.02", "Accra", "Kumasi", "Nkawkaw", "Shell Tema", "Tema", "024 123 4567", "GR 1234-24", "Kwame Mensah", "Kofi Asante", "Ama Owusu", "MTN MoMo, Telecel Cash, AirtelTigo Money"],
  ["Nigeria", "NG", "234", "en", "Nigeria", "Nigéria", "نيجيريا", "Ouest", "NGN", "nairas", "1700", "0", "1896", "Lagos", "Kano", "Ibadan", "TotalEnergies Apapa", "Apapa", "0803 123 4567", "LAG-123-AB", "Chinedu Okafor", "Ibrahim Musa", "Ngozi Adeyemi", "OPay, Moniepoint, PalmPay"],
  ["Liberia", "LR", "231", "en", "Liberia", "Libéria", "ليبيريا", "Ouest", "LRD", "dollars libériens", "210", "0", "305", "Monrovia", "Gbarnga", "Kakata", "Total Bushrod", "Bushrod Island", "077 123 4567", "A-12345", "Moses Kollie", "Joseph Flomo", "Comfort Sirleaf", "Orange Money, MTN MoMo"],
  ["Sierra Leone", "SL", "232", "en", "Sierra Leone", "Serra Leoa", "سيراليون", "Ouest", "SLE", "leones", "25", "1", "45", "Freetown", "Bo", "Makeni", "NP Kissy", "Kissy", "076 123 456", "AKL 123", "Mohamed Kamara", "Ibrahim Sesay", "Fatmata Conteh", "Orange Money, Afrimoney"],
  ["Cameroun", "CM", "237", "fr", "Cameroon", "Camarões", "الكاميرون", "Centre", "FCFA", "francs CFA", "655.957", "0", "828", "Douala", "Yaoundé", "Edéa", "Tradex Bonabéri", "Bonabéri", "6 77 12 34 56", "LT 123 AB", "Jean-Paul Mbarga", "Samuel Etoga", "Christelle Ngo Bassa", "MTN MoMo, Orange Money"],
  ["Gabon", "GA", "241", "fr", "Gabon", "Gabão", "الغابون", "Centre", "FCFA", "francs CFA", "655.957", "0", "575", "Libreville", "Franceville", "Lambaréné", "Total Owendo", "Owendo", "077 12 34 56", "GA-123-AB", "Serge Moussavou", "Patrick Ndong", "Sylvie Obame", "Airtel Money, Moov Money"],
  ["Congo", "CG", "242", "fr", "Congo", "Congo", "الكونغو", "Centre", "FCFA", "francs CFA", "655.957", "0", "695", "Brazzaville", "Pointe-Noire", "Dolisie", "Total Mpila", "Mpila", "06 612 34 56", "123-AB-4", "Arnaud Moukoko", "Christian Mabiala", "Grâce Ngoma", "MTN MoMo, Airtel Money"],
  ["Tchad", "TD", "235", "fr", "Chad", "Chade", "تشاد", "Centre", "FCFA", "francs CFA", "655.957", "0", "800", "N'Djamena", "Moundou", "Bongor", "Total Chagoua", "Chagoua", "66 12 34 56", "TC 1234 A", "Mahamat Abakar", "Idriss Moussa", "Achta Hassan", "Airtel Money, Moov Money"],
  ["Centrafrique", "CF", "236", "fr", "Central African Republic", "República Centro-Africana", "أفريقيا الوسطى", "Centre", "FCFA", "francs CFA", "655.957", "0", "1400", "Bangui", "Berbérati", "Boali", "Total PK 12", "PK 12", "75 12 34 56", "CA 1234 B", "Jean-Pierre Yakété", "Paul Ndjadder", "Sandrine Nzapali", "Orange Money, Telecel Money"],
  ["Guinée équatoriale", "GQ", "240", "es", "Equatorial Guinea", "Guiné Equatorial", "غينيا الاستوائية", "Centre", "FCFA", "francs CFA", "655.957", "0", "520", "Bata", "Mongomo", "Niefang", "Total Bata", "Bata", "222 123 456", "BN 1234 AB", "Santiago Nsue", "Pedro Obiang", "María Mangue", "Muni Dinero"],
  ["RD Congo", "CD", "243", "fr", "DR Congo", "RD Congo", "الكونغو الديمقراطية", "Centre", "CDF", "francs congolais", "3200", "0", "2635", "Kinshasa", "Matadi", "Mbanza-Ngungu", "Engen Limete", "Limete", "081 234 5678", "1234AB01", "Patrick Mukendi", "Jean Kabeya", "Grâce Mbuyi", "M-Pesa, Orange Money, Airtel Money"],
  ["São Tomé-et-Principe", "ST", "239", "pt", "São Tomé and Príncipe", "São Tomé e Príncipe", "ساو تومي وبرينسيب", "Centre", "STN", "dobras", "24.5", "1", "30", "São Tomé", "Santana", "Trindade", "ENCO São Tomé", "São Tomé", "991 2345", "ST-12-34", "Carlos Neto", "Jorge Bonfim", "Ana Pires", ""],
  ["Maroc", "MA", "212", "fr", "Morocco", "Marrocos", "المغرب", "Nord", "MAD", "dirhams", "10.8", "1", "15.01", "Casablanca", "Agadir", "Marrakech", "Afriquia Aïn Sebaâ", "Aïn Sebaâ", "06 12 34 56 78", "12345-A-6", "Youssef El Amrani", "Hassan Benali", "Fatima Zahra Idrissi", "CashPlus, Wafacash"],
  ["Algérie", "DZ", "213", "fr", "Algeria", "Argélia", "الجزائر", "Nord", "DZD", "dinars algériens", "150", "1", "31", "Alger", "Oran", "Chlef", "Naftal Rouiba", "Rouiba", "0550 12 34 56", "12345 121 16", "Karim Benali", "Rachid Bouzid", "Amina Haddad", "BaridiMob"],
  ["Tunisie", "TN", "216", "fr", "Tunisia", "Tunísia", "تونس", "Nord", "TND", "dinars tunisiens", "3.4", "1", "2.21", "Tunis", "Sfax", "Sousse", "Agil Radès", "Radès", "20 123 456", "123 TU 4567", "Mohamed Trabelsi", "Sami Ben Salah", "Leila Jaziri", "D17, Flouci"],
  ["Libye", "LY", "218", "ar", "Libya", "Líbia", "ليبيا", "Nord", "LYD", "dinars libyens", "6.3", "1", "0.15", "Tripoli", "Benghazi", "Misrata", "Brega Tripoli", "Tripoli", "091 234 5678", "5-123456", "Ahmed Al-Mabrouk", "Ali Al-Zawi", "Fatima Al-Obeidi", "Sadad, Tadawul"],
  ["Égypte", "EG", "20", "ar", "Egypt", "Egito", "مصر", "Nord", "EGP", "livres égyptiennes", "55", "1", "20.50", "Le Caire", "Alexandrie", "Tanta", "Misr Petroleum Nasr City", "Nasr City", "010 1234 5678", "ABC 1234", "Mohamed Hassan", "Ahmed Mostafa", "Mona Ibrahim", "Vodafone Cash, InstaPay"],
  ["Soudan", "SD", "249", "ar", "Sudan", "Sudão", "السودان", "Nord", "SDG", "livres soudanaises", "1000", "0", "590", "Port-Soudan", "Kassala", "Atbara", "Nile Petroleum Port-Soudan", "Port-Soudan", "091 234 5678", "PS 12345", "Osman Ahmed", "Mohamed Ali", "Amna Osman", "Bankak"],
  ["Éthiopie", "ET", "251", "en", "Ethiopia", "Etiópia", "إثيوبيا", "Est", "ETB", "birrs", "160", "1", "180.46", "Addis-Abeba", "Dire Dawa", "Adama", "Total Kality", "Kality", "091 123 4567", "3-A12345", "Abebe Kebede", "Dawit Tesfaye", "Hirut Alemu", "Telebirr, M-Pesa"],
  ["Érythrée", "ER", "291", "en", "Eritrea", "Eritreia", "إريتريا", "Est", "ERN", "nakfas", "17", "1", "30", "Asmara", "Massawa", "Ghinda", "Station Asmara", "Asmara", "07 123 456", "2-12345", "Tesfay Ghebremariam", "Yonas Haile", "Senait Tekle", ""],
  ["Djibouti", "DJ", "253", "fr", "Djibouti", "Djibuti", "جيبوتي", "Est", "DJF", "francs djiboutiens", "200", "0", "285", "Djibouti", "Dikhil", "Ali Sabieh", "Total Boulaos", "Boulaos", "77 12 34 56", "123 A 45", "Ahmed Daher", "Omar Hassan", "Fatouma Ali", "D-Money, Waafi"],
  ["Somalie", "SO", "252", "ar", "Somalia", "Somália", "الصومال", "Est", "USD", "dollars", "1.08", "1", "1.10", "Mogadiscio", "Baidoa", "Afgooye", "Station Hodan", "Hodan", "61 123 4567", "SOM 12345", "Abdi Mohamed", "Hassan Ali", "Fadumo Ahmed", "EVC Plus, Zaad, Sahal"],
  ["Kenya", "KE", "254", "en", "Kenya", "Quénia", "كينيا", "Est", "KES", "shillings kényans", "150", "1", "227.76", "Nairobi", "Mombasa", "Mtito Andei", "Rubis Industrial Area", "Industrial Area", "0712 345 678", "KDA 123A", "James Mwangi", "Peter Otieno", "Grace Wanjiku", "M-Pesa, Airtel Money"],
  ["Ouganda", "UG", "256", "en", "Uganda", "Uganda", "أوغندا", "Est", "UGX", "shillings ougandais", "4200", "0", "7014", "Kampala", "Mbarara", "Masaka", "Shell Industrial Area", "Industrial Area", "0772 123 456", "UBA 123A", "John Okello", "Moses Ssempala", "Sarah Namuli", "MTN MoMo, Airtel Money"],
  ["Tanzanie", "TZ", "255", "en", "Tanzania", "Tanzânia", "تنزانيا", "Est", "TZS", "shillings tanzaniens", "2900", "0", "4128", "Dar es Salaam", "Arusha", "Morogoro", "Puma Kurasini", "Kurasini", "0754 123 456", "T 123 ABC", "Joseph Mrema", "Hamisi Juma", "Neema Mushi", "M-Pesa, Mixx by Yas, Airtel Money"],
  ["Rwanda", "RW", "250", "en", "Rwanda", "Ruanda", "رواندا", "Est", "RWF", "francs rwandais", "1650", "0", "2927", "Kigali", "Huye", "Muhanga", "SP Gikondo", "Gikondo", "078 123 4567", "RAD 123 A", "Jean Mugabo", "Eric Habimana", "Aline Uwase", "MTN MoMo, Airtel Money"],
  ["Burundi", "BI", "257", "fr", "Burundi", "Burundi", "بوروندي", "Est", "BIF", "francs burundais", "3300", "0", "4000", "Bujumbura", "Gitega", "Bugarama", "Interpetrol Bujumbura", "Bujumbura", "79 12 34 56", "A 1234 A", "Jean-Bosco Niyonzima", "Pierre Ndayishimiye", "Claudine Irakoze", "Lumicash, Ecocash"],
  ["Soudan du Sud", "SS", "211", "en", "South Sudan", "Sudão do Sul", "جنوب السودان", "Est", "SSP", "livres sud-soudanaises", "5000", "0", "17100", "Juba", "Nimule", "Magwi", "Nile Petroleum Juba", "Juba", "092 123 4567", "SSD 123A", "Peter Deng", "James Garang", "Mary Achol", "m-Gurush"],
  ["Madagascar", "MG", "261", "fr", "Madagascar", "Madagáscar", "مدغشقر", "Est", "MGA", "ariarys", "5200", "0", "4860", "Antananarivo", "Toamasina", "Moramanga", "Jovena Ankorondrano", "Ankorondrano", "034 12 345 67", "1234 TBA", "Hery Rakoto", "Faly Randria", "Voahangy Rasoa", "MVola, Orange Money, Airtel Money"],
  ["Maurice", "MU", "230", "en", "Mauritius", "Maurícia", "موريشيوس", "Est", "MUR", "roupies", "52", "1", "78.35", "Port-Louis", "Mahébourg", "Curepipe", "Total Pailles", "Pailles", "5712 3456", "1234 JN 24", "Raj Ramdin", "Kevin Lagesse", "Priya Seetaram", "Juice, my.t money"],
  ["Seychelles", "SC", "248", "en", "Seychelles", "Seicheles", "سيشل", "Est", "SCR", "roupies seychelloises", "16", "1", "25.19", "Victoria", "Anse Royale", "Mont Fleuri", "Seypec Victoria", "Victoria", "2 512 345", "S 12345", "Jean Hoareau", "Patrick Payet", "Marie Laporte", ""],
  ["Comores", "KM", "269", "fr", "Comoros", "Comores", "جزر القمر", "Est", "KMF", "francs comoriens", "491.968", "0", "650", "Moroni", "Foumbouni", "Mbéni", "Station Moroni", "Moroni", "321 23 45", "1234 G 1", "Said Ahmed", "Ali Mohamed", "Fatima Said", "Huri Money, Mvola"],
  ["Angola", "AO", "244", "pt", "Angola", "Angola", "أنغولا", "Sud", "AOA", "kwanzas", "1050", "0", "400", "Luanda", "Lobito", "Sumbe", "Sonangol Viana", "Viana", "923 123 456", "LD-12-34-AB", "João Kiala", "Manuel Domingos", "Ana Lopes", "Multicaixa Express, Unitel Money"],
  ["Mozambique", "MZ", "258", "pt", "Mozambique", "Moçambique", "موزمبيق", "Sud", "MZN", "meticais", "72", "1", "116.94", "Maputo", "Beira", "Xai-Xai", "Petromoc Matola", "Matola", "84 123 4567", "AAA 123 MC", "Carlos Mondlane", "Manuel Sitoe", "Ana Macuácua", "M-Pesa, e-Mola, mKesh"],
  ["Afrique du Sud", "ZA", "27", "en", "South Africa", "África do Sul", "جنوب أفريقيا", "Sud", "ZAR", "rands", "20", "1", "30.85", "Johannesburg", "Durban", "Harrismith", "Engen City Deep", "City Deep", "082 123 4567", "CA 123-456", "Sipho Dlamini", "Thabo Nkosi", "Lerato Mokoena", "EFT, SnapScan"],
  ["Namibie", "NA", "264", "en", "Namibia", "Namíbia", "ناميبيا", "Sud", "NAD", "dollars namibiens", "20", "1", "30.86", "Windhoek", "Walvis Bay", "Karibib", "Puma Northern Industrial", "Northern Industrial", "081 123 4567", "N 12345 W", "Johannes Shikongo", "Petrus Nghifindaka", "Maria Amukoto", "eWallet, EFT"],
  ["Botswana", "BW", "267", "en", "Botswana", "Botsuana", "بوتسوانا", "Sud", "BWP", "pulas", "15.5", "1", "23.76", "Gaborone", "Francistown", "Palapye", "Engen Broadhurst", "Broadhurst", "71 234 567", "B 123 ABC", "Kabelo Molefe", "Thato Kgosi", "Neo Seretse", "Orange Money, MyZaka"],
  ["Zimbabwe", "ZW", "263", "en", "Zimbabwe", "Zimbabué", "زيمبابوي", "Sud", "ZWG", "ZiG", "30", "1", "54.34", "Harare", "Bulawayo", "Gweru", "Zuva Msasa", "Msasa", "077 123 4567", "ABC 1234", "Tendai Moyo", "Farai Chikore", "Rudo Ncube", "EcoCash, OneMoney"],
  ["Zambie", "ZM", "260", "en", "Zambia", "Zâmbia", "زامبيا", "Sud", "ZMW", "kwachas", "30", "1", "34.45", "Lusaka", "Ndola", "Kabwe", "Puma Heavy Industrial", "Heavy Industrial Area", "097 123 4567", "BAD 1234", "Mwila Banda", "Chanda Mulenga", "Mutinta Phiri", "Airtel Money, MTN MoMo"],
  ["Malawi", "MW", "265", "en", "Malawi", "Malawi", "مالاوي", "Sud", "MWK", "kwachas malawites", "2000", "0", "5863", "Lilongwe", "Blantyre", "Ntcheu", "Puma Kanengo", "Kanengo", "0991 234 567", "LL 1234", "Chikondi Banda", "Kondwani Phiri", "Tiwonge Mwale", "Airtel Money, TNM Mpamba"],
  ["Eswatini", "SZ", "268", "en", "Eswatini", "Essuatíni", "إسواتيني", "Sud", "SZL", "emalangeni", "20", "1", "32.25", "Mbabane", "Manzini", "Matsapha", "Galp Matsapha", "Matsapha", "7612 3456", "MSD 123 AH", "Sibusiso Dlamini", "Mandla Simelane", "Nomsa Mamba", "MTN MoMo, eMali"],
  ["Lesotho", "LS", "266", "en", "Lesotho", "Lesoto", "ليسوتو", "Sud", "LSL", "maloti", "20", "1", "36.15", "Maseru", "Maputsoe", "Teyateyaneng", "Engen Maseru", "Maseru", "5812 3456", "A 123 BCD", "Thabo Mokoena", "Lerato Mohapi", "Palesa Letsie", "M-Pesa, EcoCash"]
];
  var F = { FR: 0, ISO: 1, DIAL: 2, LANG: 3, EN: 4, PT: 5, AR: 6, REGION: 7, CUR: 8, WORDS: 9, PER_EUR: 10, DEC: 11, FUEL: 12, CITY: 13, DEST: 14, MID: 15, STATION: 16, STCITY: 17, PHONE: 18, PLATE: 19, DRIVER: 20, STAFF: 21, RECEIVER: 22, MOMO: 23 };
  var KEEP0 = 'CI BJ CG';
  function lang() { return (window.GTP_I18N && window.GTP_I18N.lang) || 'fr'; }
  function get(iso) { for (var i = 0; i < ALL.length; i++) if (ALL[i][0] === iso) return ALL[i]; return null; }
  function byFrenchName(fr) { fr = String(fr || '').toLowerCase(); for (var i = 0; i < ALL.length; i++) if (ALL[i][3].toLowerCase() === fr) return ALL[i]; return null; }
  function name(c) { if (!c) return ''; var l = lang(); if (l === 'en') return c[4]; if (l === 'pt') return c[5]; if (l === 'es') return ES[c[0]] || c[4]; if (l === 'ar' && c.length > 6) return c[6]; return c[3]; }
  function flag(iso) { if (!iso || iso.length !== 2) return ''; iso = iso.toUpperCase(); return String.fromCodePoint(iso.charCodeAt(0) - 65 + 0x1F1E6) + String.fromCodePoint(iso.charCodeAt(1) - 65 + 0x1F1E6); }
  /* Numéro au format international (chiffres seuls) selon le pays choisi. Sénégal : 9 chiffres → 221 + numéro. */
  function intl(raw, countryFr) {
    if (raw == null) return '';
    var t = String(raw).trim(), d = t.replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) return d.substring(2);
    if (t.charAt(0) === '+') return d;
    var home = byFrenchName(countryFr) || get('SN'), dial = home[1];
    if (d.indexOf(dial) === 0 && d.length >= dial.length + 8) return d;
    if (d.charAt(0) === '0' && KEEP0.indexOf(home[0]) < 0) d = d.substring(1);
    return dial + d;
  }
  /* Pays d'un numéro : indicatif international, sinon le pays de l'entreprise. */
  function fromPhone(raw, companyCountryFr) {
    if (raw == null) return null;
    var t = String(raw).trim(), d = t.replace(/[^0-9]/g, '');
    if (!d) return null;
    var isIntl = t.charAt(0) === '+' || d.indexOf('00') === 0;
    if (d.indexOf('00') === 0) d = d.substring(2);
    var home = byFrenchName(companyCountryFr);
    if (!isIntl && d.length <= 9) return home;
    if (!isIntl && home && d.indexOf(home[1]) === 0) return home;
    var best = null;
    ALL.forEach(function (c) { if (d.indexOf(c[1]) === 0 && (!best || c[1].length > best[1].length)) best = c; });
    if (best) return best;
    return isIntl ? null : home;
  }
  /* Numéro complet pour WhatsApp (ajoute l'indicatif du pays de l'entreprise si besoin). */
  function waNumber(raw, companyCountryFr) {
    if (raw == null) return '';
    var t = String(raw).trim(), d = t.replace(/[^0-9]/g, '');
    if (d.indexOf('00') === 0) return d.substring(2);
    if (t.charAt(0) === '+') return d;
    var home = byFrenchName(companyCountryFr);
    if (home && d.length <= 9 && d) { if (d.charAt(0) === '0') d = d.substring(1); return home[1] + d; }
    return d;
  }
  function af(fr) { for (var i = 0; i < AF.length; i++) if (AF[i][0] === fr) return AF[i]; return null; }
  function words(fr) { var c = af(fr); return c ? c[F.WORDS] : 'francs CFA'; }
  function perEur(fr) { var c = af(fr), v = c ? parseFloat(c[F.PER_EUR]) : NaN; return isNaN(v) ? 655.957 : v; }
  function momo(fr) { var c = af(fr); if (!c || !c[F.MOMO]) return []; return c[F.MOMO].split(', ').map(function (m) { return m.trim(); }); }
  /* Ligne d'exemples (20 colonnes) construite à partir des données du pays, comme Afrique.exRow(). */
  function exRow(fr) {
    var c = af(fr); if (!c || !c[F.CITY]) return null;
    var m = momo(fr), first = m.length ? m[0] : 'virement', others = m.length > 1 ? m.slice(1).join(', ') + '…' : 'Chèque, carte bancaire…';
    return [c[F.FR], c[F.CITY], c[F.DEST], c[F.MID], c[F.STATION], c[F.STCITY], c[F.PHONE], c[F.PLATE], c[F.DRIVER], c[F.STAFF], c[F.RECEIVER],
      'Zone industrielle, ' + c[F.CITY], 'Centre-ville, ' + c[F.CITY], 'Grand marché, ' + c[F.CITY], others, first + '…',
      'RC ' + c[F.CITY] + ' 2024 B 1234', 'Paiement à 30 jours. ' + (m.length ? first + ' : ' + c[F.PHONE] : 'Virement bancaire'), c[F.FUEL], 'Péage de ' + c[F.MID]];
  }
  function searchText(c) { return c[F.FR] + ' ' + c[F.EN] + ' ' + c[F.PT] + ' ' + c[F.AR] + ' ' + (ES[c[F.ISO]] || '') + ' +' + c[F.DIAL] + ' ' + c[F.DIAL] + ' ' + c[F.CUR] + ' ' + c[F.WORDS] + ' ' + c[F.ISO]; }
  window.GTP_PAYS = { ALL: ALL, AF: AF, F: F, REGIONS: ['Ouest', 'Centre', 'Nord', 'Est', 'Sud'],
    REGION_NAMES: ["Afrique de l'Ouest", 'Afrique centrale', 'Afrique du Nord', "Afrique de l'Est et océan Indien", 'Afrique australe'],
    get: get, byFrenchName: byFrenchName, name: name, esName: function (iso) { return ES[iso] || null; }, flag: flag, intl: intl, fromPhone: fromPhone, waNumber: waNumber,
    af: af, words: words, perEur: perEur, momo: momo, exRow: exRow, searchText: searchText };
})();
