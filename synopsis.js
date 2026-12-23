// Brief book synopses written from an inerrantist perspective: Scripture is
// fully inspired and true in all it affirms, and each book is treated as
// historically reliable and authored by the person it names (or, where a book
// is anonymous, by a candidate the text and early church tradition support).
// Fields: authors (candidate authors, traditional view first), date
// (approximate composition), ideas (key themes), purpose (why the book was
// written).
const BOOK_SYNOPSIS = {
  "Genesis": {
    authors: ["Moses"],
    date: "c. 1446–1406 BC (during/after the Exodus)",
    ideas: "Creation by God's word; humanity made in God's image and fallen in sin; covenant promises to Abraham; God's sovereign providence over families and nations.",
    purpose: "To record the origin of the world, humanity, sin, and redemption, and to establish God's covenant with Abraham through whom all nations would be blessed.",
  },
  "Exodus": {
    authors: ["Moses"],
    date: "c. 1446–1406 BC",
    ideas: "God's deliverance of Israel from Egypt; the Passover; the giving of the law at Sinai; the tabernacle as God dwelling with his people.",
    purpose: "To show that the LORD redeems his covenant people and binds them to himself by covenant law and worship.",
  },
  "Leviticus": {
    authors: ["Moses"],
    date: "c. 1446–1406 BC",
    ideas: "Holiness of God; sacrificial atonement; priesthood; clean and unclean; the Day of Atonement; holiness in daily life.",
    purpose: "To instruct Israel how a holy God may be approached through sacrifice and how his redeemed people must live in holiness.",
  },
  "Numbers": {
    authors: ["Moses"],
    date: "c. 1446–1406 BC",
    ideas: "Wilderness wandering; God's faithfulness amid Israel's unbelief; the census and encampment; the Bronze Serpent; promised rest in Canaan.",
    purpose: "To record Israel's journey from Sinai to Moab and warn a new generation to trust God's promises rather than repeat the rebellion of their parents.",
  },
  "Deuteronomy": {
    authors: ["Moses"],
    date: "c. 1406 BC",
    ideas: "One LORD and one sanctuary; love and obedience to the covenant; blessing and curse; a promised Prophet like Moses; circumcision of the heart.",
    purpose: "To renew God's covenant with Israel on the plains of Moab, calling them to wholehearted love and obedience as they enter the land.",
  },
  "Joshua": {
    authors: ["Joshua", "possibly an eyewitness editor (e.g. Eleazar's son Phinehas)"],
    date: "c. 1406–1380 BC",
    ideas: "God gives the land as promised; conquest and inheritance; covenant renewal; obedience brings blessing, compromise brings trouble.",
    purpose: "To demonstrate that God keeps his promises to give Israel the land, and to call God's people to faithful obedience in possessing it.",
  },
  "Judges": {
    authors: ["Samuel (traditional Jewish attribution)", "possibly other early prophets"],
    date: "c. 1050–1000 BC (events c. 1380–1050 BC)",
    ideas: "Israel's cycles of sin, oppression, crying out, and deliverance; God's patient mercy; raised-up judges; the need for a righteous king.",
    purpose: "To show the moral chaos that results when each person does what is right in their own eyes, and to point to the need for godly leadership.",
  },
  "Ruth": {
    authors: ["Anonymous", "Samuel is a traditional candidate"],
    date: "c. 1050–1000 BC (events during the period of the Judges)",
    ideas: "Covenant faithfulness (chesed); redemption by a kinsman-redeemer; God's providence in ordinary life; inclusion of a Moabitess in David's line.",
    purpose: "To display God's faithful love and providence, preserve the ancestry of King David, and show that Gentile faith is welcomed into God's covenant people.",
  },
  "1 Samuel": {
    authors: ["Samuel", "plus later prophetic writers (Gad and Nathan) who preserved his words as named in 1 Chronicles 29:29"],
    date: "c. 1050–930 BC",
    ideas: "God answers prayer (Samuel's birth); the transition from judges to kings; Saul's failure; David's anointing and rise in adversity.",
    purpose: "To trace the establishment of Israel's monarchy and show that God exalts those who honor him while rejecting self-willed leadership.",
  },
  "2 Samuel": {
    authors: ["Samuel's successors (Gad and Nathan are named as recorders)"],
    date: "c. 1050–930 BC",
    ideas: "David's reign; God's covenant with David's house; sin's devastating consequences (Bathsheba, Absalom); repentance and restored blessing.",
    purpose: "To record the triumph and failure of David's kingship and to establish the everlasting covenant God made with David's dynasty.",
  },
  "1 Kings": {
    authors: ["Anonymous", "Jeremiah is a traditional candidate"],
    date: "c. 600–560 BC (covering c. 970–853 BC)",
    ideas: "Solomon's temple but divided heart; the split kingdom; prophetic confrontations (Elijah); covenant faithfulness judged by the law.",
    purpose: "To evaluate Israel's and Judah's kings by the law of God and explain the unfaithfulness that leads toward exile.",
  },
  "2 Kings": {
    authors: ["Anonymous", "Jeremiah is a traditional candidate"],
    date: "c. 600–560 BC (covering c. 853–560 BC)",
    ideas: "Reforming and failing kings; the prophetic ministry of Elisha; Assyria's fall of Israel; Babylon's fall of Judah; the exile explained.",
    purpose: "To show that the exile of Israel and Judah was the just result of persistent idolatry and covenant unfaithfulness, while hope endures in God's promises.",
  },
  "1 Chronicles": {
    authors: ["Ezra (traditional Jewish attribution)", "possibly other chronicler scribes"],
    date: "c. 450–400 BC (events c. 1000–970 BC)",
    ideas: "Genealogies from Adam to David; David's concern for the ark and temple; worship instituted by David; the importance of the priests and Levites.",
    purpose: "To reassure the returned exiles of God's enduring covenant with David and to renew Israel's worship life around the temple.",
  },
  "2 Chronicles": {
    authors: ["Ezra (traditional Jewish attribution)", "possibly other chronicler scribes"],
    date: "c. 450–400 BC (events c. 970–538 BC)",
    ideas: "The temple as the center of national life; seven revivals; God's covenant renewal under kings like Asa, Jehoshaphat, Hezekiah, and Josiah; exile and hope of return.",
    purpose: "To demonstrate that seeking the LORD brings blessing and forsaking him brings ruin, and to encourage faithful worship after the exile.",
  },
  "Ezra": {
    authors: ["Ezra"],
    date: "c. 450–400 BC (events 538–457 BC)",
    ideas: "God's providential stirring of Cyrus; return and temple rebuilding; opposition overcome; Ezra's leadership and covenant reform.",
    purpose: "To record the return from exile, the rebuilding of the temple, and the restoration of God's people to covenant faithfulness.",
  },
  "Nehemiah": {
    authors: ["Nehemiah"],
    date: "c. 445–420 BC (events 445–430 BC)",
    ideas: "Prayer and planning; rebuilding the wall despite opposition; restoration of the law; covenant renewal and worship.",
    purpose: "To show God's faithfulness in restoring Jerusalem's walls and spiritual life, and to model godly leadership and prayer.",
  },
  "Esther": {
    authors: ["Anonymous", "Mordecai is a traditional candidate"],
    date: "c. 470–400 BC (events c. 483–473 BC)",
    ideas: "God's hidden providence; courage and wisdom; reversal of destruction; Jewish identity and deliverance.",
    purpose: "To explain the origin of Purim and assure Israel that God sovereignly protects his people even when his name is not spoken.",
  },
  "Job": {
    authors: ["Anonymous", "Moses, Solomon, or an unknown ancient sage are candidates"],
    date: "unknown; possibly patriarchal (c. 2000–1800 BC), written later",
    ideas: "The fear of God is not merely transactional; suffering can befall the righteous; God's wisdom exceeds human understanding; faith amid pain.",
    purpose: "To teach that God is sovereign and righteous even in suffering, and that faith must trust God's wisdom rather than demand explanations.",
  },
  "Psalms": {
    authors: ["David (73 psalms)", "Asaph and the sons of Korah", "Solomon, Moses, Ethan, and Heman"],
    date: "c. 1410–430 BC, collected over centuries",
    ideas: "Praise, lament, thanksgiving, and trust; the LORD's kingship; the Davidic Messianic hope; the law as delight; worship and prayer.",
    purpose: "To give God's people a hymnbook for worship and prayer, teaching them to praise, lament, and trust the LORD in every circumstance.",
  },
  "Proverbs": {
    authors: ["Solomon", "Agur and Lemuel (chapters 30–31)", "Hezekiah's men who collected proverbs"],
    date: "c. 970–700 BC",
    ideas: "The fear of the LORD is the beginning of wisdom; wisdom vs. folly; the tongue; diligence; the virtuous life; advice on speech, marriage, and work.",
    purpose: "To impart practical, God-centered wisdom for godly living in every area of daily life.",
  },
  "Ecclesiastes": {
    authors: ["Solomon (the Preacher, Qoheleth)"],
    date: "c. 940–930 BC",
    ideas: "Hevel ('vapor') of life under the sun; God's goodness in ordinary gifts; limits of human knowledge; the fear of God and keeping his commands.",
    purpose: "To expose the emptiness of life without God and direct the reader to fear God, receive his gifts thankfully, and live wisely.",
  },
  "Song of Solomon": {
    authors: ["Solomon (traditional)"],
    date: "c. 960–930 BC",
    ideas: "The goodness of marital love; mutual delight and desire; covenant fidelity; the beauty of love rightly ordered.",
    purpose: "To celebrate God-given love between husband and wife and to picture the covenant love between God and his people.",
  },
  "Isaiah": {
    authors: ["Isaiah the prophet (chs. 1–39 and 40–66, one book with a unified message)"],
    date: "c. 740–680 BC",
    ideas: "The Holy One of Israel; the Servant Songs; the virgin birth and Immanuel; substitutionary atonement; comfort for exiles; new creation.",
    purpose: "To call Judah and the nations to trust the LORD alone, announce his judgment on sin, and foretell the Servant of the LORD through whom salvation comes.",
  },
  "Jeremiah": {
    authors: ["Jeremiah (with his scribe Baruch)"],
    date: "c. 627–586 BC",
    ideas: "The new covenant written on the heart; covenant unfaithfulness; God's sovereign call; judgment and restoration; tears for a wayward people.",
    purpose: "To announce God's coming judgment on Judah for idolatry and to proclaim the hope of a new covenant and restoration beyond exile.",
  },
  "Lamentations": {
    authors: ["Jeremiah (traditional)"],
    date: "c. 586–580 BC",
    ideas: "Grief over Jerusalem's destruction; God's justice and mercy; 'great is your faithfulness'; confession and renewed hope.",
    purpose: "To give God's people a model of honest lament after judgment, acknowledging God's righteousness while hoping in his mercy.",
  },
  "Ezekiel": {
    authors: ["Ezekiel"],
    date: "c. 593–571 BC",
    ideas: "God's glory and the exile; judgment on Judah and the nations; the valley of dry bones; a new heart and spirit; a new temple.",
    purpose: "To show the exiled people God's glory and holiness, explain the justice of the exile, and promise restoration and a renewed temple among them.",
  },
  "Daniel": {
    authors: ["Daniel"],
    date: "c. 605–536 BC (some passages in the reigns of Belshazzar and Darius)",
    ideas: "God's sovereign rule over empires; faithful living under pagan rule; dreams and visions of history; the Son of Man; resurrection.",
    purpose: "To encourage faithful, prayerful living under pagan empires and to reaffirm that the Most High rules the kingdom of men.",
  },
  "Hosea": {
    authors: ["Hosea"],
    date: "c. 755–715 BC",
    ideas: "God's covenant love; Israel's unfaithfulness as adultery; knowledge of God; judgment and restoration; love unmerited.",
    purpose: "To portray Israel's spiritual unfaithfulness through the marriage of Hosea and Gomer and call the people back to covenant love.",
  },
  "Joel": {
    authors: ["Joel"],
    date: "uncertain; c. 835–800 BC (early) or c. 500–400 BC (post-exilic)",
    ideas: "The day of the LORD; locust judgment as a call to repentance; outpouring of the Spirit; restoration of the land.",
    purpose: "To call the people to repentance in the face of a devastating locust plague and to announce the LORD's future day of judgment and restoration.",
  },
  "Amos": {
    authors: ["Amos"],
    date: "c. 760–750 BC",
    ideas: "Social injustice and religious hypocrisy judged; God's sovereign power; the moral law; restoration of David's fallen tent.",
    purpose: "To confront Israel's complacency and oppression with God's demand for justice and righteousness, while affirming the surety of his judgment.",
  },
  "Obadiah": {
    authors: ["Obadiah"],
    date: "c. 586 BC (after Jerusalem's fall) or possibly c. 850 BC",
    ideas: "Edom's pride and cruelty toward Jacob; the day of the LORD against nations; the LORD's kingdom and Israel's restoration.",
    purpose: "To announce God's judgment on Edom's arrogance and call for trust in the LORD who reigns over all nations.",
  },
  "Jonah": {
    authors: ["Jonah (son of Amittai)"],
    date: "c. 780–750 BC (events during Jeroboam II's reign; written afterward)",
    ideas: "God's universal mercy and sovereign pursuit; the prophet's reluctance; repentance; God's concern for the nations.",
    purpose: "To reveal God's merciful character toward repentant sinners, including Gentiles, and to rebuke a narrow prophet with a hard heart.",
  },
  "Micah": {
    authors: ["Micah"],
    date: "c. 740–700 BC",
    ideas: "Judgment on corrupt leaders and false prophets; the LORD's demand for justice, mercy, and humble walk; the ruler from Bethlehem; forgiveness of sin.",
    purpose: "To announce judgment on Israel and Judah for injustice and idolatry while promising the Messiah from Bethlehem and the triumph of God's mercy.",
  },
  "Nahum": {
    authors: ["Nahum"],
    date: "c. 660–630 BC",
    ideas: "God's jealousy and vengeance against oppressors; his goodness as a refuge; Nineveh's fall; the sure destruction of tyrants.",
    purpose: "To comfort Judah by announcing the coming fall of oppressive Assyria and proclaiming that the LORD is a stronghold for those who trust him.",
  },
  "Habakkuk": {
    authors: ["Habakkuk"],
    date: "c. 610–600 BC",
    ideas: "Faith amid unanswered questions; God's use of Babylon; 'the just shall live by his faith'; sovereign God answers with hope.",
    purpose: "To explore the problem of evil from a believer's perspective and to teach that the righteous live by faith in the sovereign God.",
  },
  "Zephaniah": {
    authors: ["Zephaniah"],
    date: "c. 640–621 BC",
    ideas: "The great day of the LORD; judgment on Judah and the nations; purification of the remnant; the LORD rejoices over his people.",
    purpose: "To call Judah to humility and repentance before the coming judgment and to promise restoration to a humble, trusting remnant.",
  },
  "Haggai": {
    authors: ["Haggai"],
    date: "c. 520 BC",
    ideas: "Priorities: build God's house first; God's presence and future glory of the temple; blessing for obedience; covenant faithfulness.",
    purpose: "To stir the returned exiles to rebuild the temple and to encourage them that the LORD's presence and future glory make the work worthwhile.",
  },
  "Zechariah": {
    authors: ["Zechariah"],
    date: "c. 520–470 BC",
    ideas: "Night visions of God's restoration; the coming King on a donkey; pierced One; cleansing fountain; the LORD's cleansing and reign.",
    purpose: "To encourage the post-exilic community with visions of God's restoration, the coming Messiah, and the future glory of his kingdom.",
  },
  "Malachi": {
    authors: ["Malachi"],
    date: "c. 460–430 BC",
    ideas: "God's covenant love; corrupt offerings and priesthood; marriage and divorce; tithes; the messenger who prepares the way; the Sun of Righteousness.",
    purpose: "To charge God's people with religious formalism and social failure and to call them back to wholehearted love and worship while announcing the coming day of the LORD.",
  },
};

// New Testament entries live in synopsis-nt.js (BOOK_SYNOPSIS_NT) so the
// dataset stays split into digestible files; merge them here.
if (typeof BOOK_SYNOPSIS_NT === "object" && BOOK_SYNOPSIS_NT !== null) {
  Object.assign(BOOK_SYNOPSIS, BOOK_SYNOPSIS_NT);
}
