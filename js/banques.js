/* Gestion Transport Pro — les banques proposées dans chaque pays (v42)
   Le propriétaire, 27/12/2026 : « le logiciel doit proposer les 15 banques les plus populaires de chaque pays ; chaque entreprise peut ajouter ses propres comptes et noms ».
   Au plus 15 par pays, les plus connues d'abord (il n'existe pas de classement officiel de popularité). Pays de l'UEMOA (SN, ML, CI, BF, NE, TG, BJ, GW) : seulement des banques
   agréées, d'après la liste de la Commission bancaire de l'UMOA au 29 juin 2026. Autres pays : listes publiques des banques. Quelques pays ont moins de 15 banques.
   Ce n'est qu'une aide : l'entreprise peut toujours écrire un autre nom. */
(function () {
  'use strict';
  var B = {
    SN: 'CBAO|Société Générale Sénégal|Ecobank|Bank of Africa (BOA)|Banque de l\'Habitat du Sénégal (BHS)|Banque Atlantique|La Banque Agricole (LBA)|UBA|Orabank|Banque Islamique du Sénégal (BIS)|Sunu Bank|BNDE|Crédit du Sénégal|NSIA Banque|Coris Bank',
    ML: 'Banque de Développement du Mali (BDM)|Banque Nationale de Développement Agricole (BNDA)|Banque Malienne de Solidarité (BMS)|Bank of Africa (BOA)|Ecobank|Banque Atlantique|BIM|Orabank|Coris Bank|UBA|BSIC|BCI Mali|AFG Bank|Banque Commerciale du Sahel (BCS)',
    CI: 'Société Générale Côte d\'Ivoire|Société Ivoirienne de Banque (SIB)|Ecobank|NSIA Banque|Banque Atlantique|BICICI|Bank of Africa (BOA)|Coris Bank|Banque Nationale d\'Investissement (BNI)|Orabank|UBA|BDU|Bridge Bank|AFG Bank|Orange Bank',
    BF: 'Coris Bank|Ecobank|Bank of Africa (BOA)|Société Générale Burkina Faso|UBA|Banque Atlantique|Vista Bank|Banque Commerciale du Burkina (BCB)|Orabank|Banque Agricole du Faso (BADF)|IB Bank|Wendkuni Bank|BSIC|CBAO|Banque Postale du Burkina Faso',
    NE: 'Sonibank|Bank of Africa (BOA)|BIA Niger|Ecobank|Orabank|Banque Atlantique|Banque Agricole du Niger (BAGRI)|BSIC|Banque Islamique du Niger (BIN)|Coris Bank|CBAO|Banque Commerciale du Niger (BCN)|Banque de l\'Habitat du Niger (BHN)|BRM',
    TG: 'Ecobank|Orabank|Union Togolaise de Banque (UTB)|IB Bank|Bank of Africa (BOA)|Banque Atlantique|Coris Bank|BIA Togo|Sunu Bank|BSIC|NSIA Banque|Société Générale|SIAB|BDM',
    BJ: 'Bank of Africa (BOA)|Ecobank|BIIC|NSIA Banque|Orabank|Coris Bank|Banque Atlantique|UBA|Société Générale Bénin|BGFIBank|BSIC|CBAO|Sonibank|Bange Bank',
    GW: 'Ecobank|Banco da África Ocidental (BAO)|Banco da União (BDU)|Orabank|Banque Atlantique|Coris Bank',
    GN: 'Société Générale Guinée|Ecobank|Vista Gui|Vista Bank|Orabank|UBA|Afriland First Bank|BSIC|Coris Bank|Access Bank|BCI Guinée|NSIA Banque|Banque Islamique de Guinée (BIG)|Banque Nationale de Guinée (BNG)|AFG Bank',
    GM: 'Trust Bank|GTBank|Ecobank|Standard Chartered|Access Bank|Zenith Bank|First Bank|Vista Bank|Agib Bank|Mega Bank|BSIC|Bloom Bank',
    MR: 'Banque Populaire de Mauritanie (BPM)|BMCI|Banque Nationale de Mauritanie (BNM)|Générale de Banque de Mauritanie (GBM)|BCI|Attijari Bank|Chinguitty Bank|BAMIS|Banque El Amana (BEA)|Orabank|Société Générale Mauritanie|Banque Islamique de Mauritanie (BIM)|Banque Muamelat As Sahiha (BMS)|Nouvelle Banque de Mauritanie (NBM)|IBM',
    CV: 'Banco Comercial do Atlântico (BCA)|Caixa Económica de Cabo Verde|Banco Caboverdiano de Negócios (BCN)|Banco Interatlântico (BI)|BAI Cabo Verde|Ecobank|iiB West Africa',
    GH: 'GCB Bank|Ecobank|Absa|Stanbic Bank|Fidelity Bank|CalBank|Agricultural Development Bank (ADB)|Zenith Bank|Access Bank|Consolidated Bank Ghana (CBG)|Société Générale Ghana|Republic Bank|Prudential Bank|UBA|GTBank',
    NG: 'Access Bank|Zenith Bank|GTBank|First Bank|UBA|Fidelity Bank|FCMB|Union Bank|Stanbic IBTC|Sterling Bank|Wema Bank|Ecobank|Polaris Bank|Keystone Bank|Jaiz Bank',
    LR: 'Ecobank|LBDI|International Bank Liberia|UBA|GTBank|Afriland First Bank|SIB Liberia|Bloom Bank|Access Bank',
    SL: 'Sierra Leone Commercial Bank (SLCB)|Rokel Commercial Bank|Union Trust Bank (UTB)|Ecobank|GTBank|Zenith Bank|UBA|Access Bank|First Bank|Standard Chartered|Vista Bank|Skye Bank|Bloom Bank|Commerce and Mortgage Bank',
    CM: 'Afriland First Bank|BICEC|SCB Cameroun|Société Générale Cameroun|Ecobank|UBA|CCA-Bank|BGFIBank|Commercial Bank Cameroun (CBC)|Union Bank of Cameroon (UBC)|NFC Bank|La Régionale Bank|Access Bank|BC-PME|Bange Bank',
    GA: 'BGFIBank|UGB|BICIG|Orabank|Ecobank|UBA|AFG Bank|Citibank',
    CG: 'BGFIBank|La Congolaise de Banque (LCB)|Banque Commerciale Internationale (BCI)|Crédit du Congo|Ecobank|UBA|MUCODEC|Banque Postale du Congo|Société Générale Congo|BSCA Bank',
    TD: 'Ecobank|Commercial Bank Tchad (CBT)|Société Générale Tchad|Orabank|Banque Commerciale du Chari (BCC)|UBA|BSIC|Banque Agricole et Commerciale (BAC)|Banque de l\'Habitat du Tchad (BHT)',
    CF: 'Ecobank|Commercial Bank Centrafrique (CBCA)|Banque Populaire Maroco-Centrafricaine (BPMC)|BSIC',
    GQ: 'BANGE|CCEI Bank|BGFIBank|Ecobank|Société Générale (SGBGE)',
    CD: 'Rawbank|Equity BCDC|TMB|Ecobank|FirstBank DRC|Access Bank|UBA|BGFIBank|Bank of Africa (BOA)|Afriland First Bank|Standard Bank|Sofibanque|Solidaire Banque|CRDB Bank|Citibank',
    ST: 'Banco Internacional de São Tomé e Príncipe (BISTP)|Afriland First Bank|Ecobank|BGFIBank|Energy Bank',
    MA: 'Attijariwafa Bank|Banque Populaire|Bank of Africa|CIH Bank|Crédit Agricole du Maroc|Al Barid Bank|BMCI|Saham Bank|Crédit du Maroc|CFG Bank|Umnia Bank|Bank Assafa|Al Akhdar Bank|Bank Al Yousr|Arab Bank',
    DZ: 'Banque Nationale d\'Algérie (BNA)|Banque Extérieure d\'Algérie (BEA)|Crédit Populaire d\'Algérie (CPA)|BADR|Banque de Développement Local (BDL)|CNEP Banque|Al Baraka|Société Générale Algérie|BNP Paribas El Djazaïr|Gulf Bank Algeria (AGB)|Natixis Algérie|Al Salam Bank|Bank ABC|Fransabank|Housing Bank',
    TN: 'BIAT|Banque Nationale Agricole (BNA)|STB|Attijari Bank|Amen Bank|BH Bank|Banque de Tunisie|ATB|UIB|UBCI|Banque Zitouna|Wifak Bank|Al Baraka Bank|QNB|BTK',
    LY: 'Jumhouria Bank|National Commercial Bank|Wahda Bank|Sahara Bank|North Africa Bank|Bank of Commerce and Development|Aman Bank|Assaray Bank|Libyan Islamic Bank|Al Yaqeen Bank|Nuran Bank|United Bank|Mediterranean Bank|Al Wafa Bank',
    EG: 'National Bank of Egypt|Banque Misr|Commercial International Bank (CIB)|QNB|Banque du Caire|Bank of Alexandria|Faisal Islamic Bank|HSBC Egypt|Arab African International Bank|Abu Dhabi Islamic Bank (ADIB)|Credit Agricole Egypt|Housing and Development Bank|Emirates NBD|Agricultural Bank of Egypt|Suez Canal Bank',
    SD: 'Bank of Khartoum|Faisal Islamic Bank|Omdurman National Bank|Agricultural Bank of Sudan|Al Baraka Bank|Al Salam Bank|Tadamon Islamic Bank|Animal Resources Bank|Al Nile Bank|Sudanese French Bank|Farmers Commercial Bank|Saudi Sudanese Bank|Blue Nile Mashreg Bank|United Capital Bank',
    ET: 'Commercial Bank of Ethiopia|Awash Bank|Dashen Bank|Bank of Abyssinia|Cooperative Bank of Oromia|Hibret Bank|Wegagen Bank|Nib International Bank|Oromia Bank|Zemen Bank|Abay Bank|Bunna Bank|Berhan Bank|Enat Bank|Lion International Bank',
    ER: 'Commercial Bank of Eritrea|Housing and Commerce Bank of Eritrea|Eritrean Investment and Development Bank',
    DJ: 'BCIMR|Bank of Africa (BOA)|Salaam African Bank|CAC International Bank|East Africa Bank|Saba African Bank|Exim Bank Djibouti|Dahabshil Bank|BDCD|International Business Bank',
    SO: 'Dahabshil Bank|Salaam Somali Bank|IBS Bank|Premier Bank|Amal Bank|MyBank|Sombank|Amana Bank|Galaxy International Bank',
    KE: 'Equity Bank|KCB Bank|Co-operative Bank|NCBA|Absa|Stanbic Bank|I&M Bank|Diamond Trust Bank (DTB)|Family Bank|Standard Chartered|Ecobank|National Bank of Kenya|Prime Bank|Gulf African Bank|SBM Bank',
    UG: 'Stanbic Bank|Centenary Bank|Absa|dfcu Bank|Equity Bank|Standard Chartered|PostBank Uganda|Housing Finance Bank|Diamond Trust Bank (DTB)|KCB Bank|Bank of Africa (BOA)|Ecobank|Bank of Baroda|UBA|Finance Trust Bank',
    TZ: 'CRDB Bank|NMB Bank|NBC|Exim Bank|Stanbic Bank|Diamond Trust Bank (DTB)|Tanzania Commercial Bank (TCB)|Absa|Equity Bank|KCB Bank|Azania Bank|Amana Bank|Akiba Commercial Bank|I&M Bank|Bank of Africa (BOA)',
    RW: 'Bank of Kigali|BPR Bank|I&M Bank|Equity Bank|Ecobank|Access Bank|NCBA|GTBank|Bank of Africa (BOA)|Development Bank of Rwanda (BRD)',
    BI: 'Bancobu|Interbank Burundi (IBB)|Banque de Crédit de Bujumbura (BCB)|KCB Bank|CRDB Bank|Ecobank|BBCI|Finbank|BGF|Diamond Trust Bank (DTB)|BIJE',
    SS: 'Equity Bank|KCB Bank|Co-operative Bank|Ecobank|Stanbic Bank|Cooperative Bank of South Sudan|Ivory Bank|Eden Commercial Bank|Alpha Commercial Bank|Kush Bank|Buffalo Commercial Bank|Nile Commercial Bank|Liberty Commercial Bank',
    MG: 'BNI Madagascar|Bank of Africa (BOA)|BRED Madagasikara|Société Générale Madagasikara|MCB Madagascar|AccèsBanque|BGFIBank|SBM Bank|Baobab Banque|BMOI|Caisse d\'Épargne de Madagascar',
    MU: 'Mauritius Commercial Bank (MCB)|SBM Bank|Absa|MauBank|AfrAsia Bank|HSBC|Bank One|ABC Banking|Standard Chartered|Bank of Baroda|SBI Mauritius|Habib Bank|BCP Bank|Standard Bank|Investec',
    SC: 'Seychelles Commercial Bank|Nouvobanq (SIMBC)|Absa|MCB Seychelles|Bank of Baroda|Al Salam Bank|Bank of Ceylon|Development Bank of Seychelles',
    KM: 'Exim Bank Comores|Banque de Développement des Comores (BDC)|BFC|AFG Bank|BPC|Banque Postale',
    AO: 'BAI|BFA|Banco BIC|BPC|Banco Millennium Atlântico|Standard Bank|Banco Sol|Banco Keve|Banco Económico|Caixa Angola|BCI|Banco Yetu|BNI|Access Bank|Banco Comercial do Huambo',
    MZ: 'Millennium bim|BCI|Standard Bank|Absa|Moza Banco|FNB|Access Bank|Letshego|Nedbank|Ecobank|FDH|Banco Nacional de Investimento (BNI)|Vista Bank|Socremo',
    ZA: 'Capitec Bank|Standard Bank|FNB|Absa|Nedbank|Investec|TymeBank|African Bank|Discovery Bank|Bidvest Bank|Sasfin Bank|Albaraka Bank|Mercantile Bank|Bank Zero|Access Bank',
    NA: 'Bank Windhoek|FNB Namibia|Standard Bank|Nedbank|Letshego Bank|Bank BIC|Trustco Bank',
    BW: 'FNB Botswana|Absa|Stanbic Bank|Standard Chartered|Access Bank|Bank Gaborone|Botswana Savings Bank|First Capital Bank|Bank of Baroda|Letshego|BBS Bank',
    ZW: 'CBZ Bank|Stanbic Bank|CABS|FBC Bank|Steward Bank|ZB Bank|NMB Bank|First Capital Bank|Nedbank|BancABC|Ecobank|AFC Commercial Bank|POSB|Metbank',
    ZM: 'Zanaco|Stanbic Bank|Absa|FNB|Standard Chartered|Access Bank|Indo Zambia Bank|Ecobank|UBA|AB Bank|First Capital Bank|Zambia Industrial Commercial Bank (ZICB)|Bank of China|First Alliance Bank',
    MW: 'National Bank of Malawi|Standard Bank|FDH Bank|NBS Bank|First Capital Bank|Ecobank|CDH Investment Bank|Centenary Bank',
    SZ: 'Standard Bank|FNB|Nedbank|Eswatini Bank|Eswatini Building Society',
    LS: 'Standard Lesotho Bank|FNB|Nedbank|Lesotho PostBank'
  };
  /* Les banques du pays de l'entreprise (nom français du pays) */
  window.GTP_BANQUES = { of: function (iso) { return B[iso] ? B[iso].split('|') : []; }, all: B };
})();
