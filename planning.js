const chatsContainer = document.querySelector(".chats-container");
const promptForm = document.querySelector(".prompt-form");
const promptInput = promptForm.querySelector(".prompt-input");
const sendPromptBtn = document.querySelector("#send-prompt-btn");
const fileInput = promptForm.querySelector("#file-input");
const fileUploadWrapper = promptForm.querySelector(".file-upload-wrapper");
const themeToggle = document.querySelector("#theme-toggle-btn");
const generateTripBtn = document.querySelector("#generate-trip-btn");
const checklistEl = document.querySelector("#checklist");
const ringFill = document.querySelector("#ring-fill");
const progressCount = document.querySelector("#progress-count");
const progressSub = document.querySelector("#progress-sub");
const checklistHeading = document.querySelector("#checklist-heading");
const generateSub = document.querySelector("#generate-sub");

//API Setup — key lives in config.js (shared with itinerary.js's Change/Add suggestions)

const RING_CIRCUMFERENCE = 169.6; // 2 * PI * 27
const HANDOFF_KEY = "raoute_initial_query";
const ITINERARY_KEY = "raoute_itinerary";
const FIELD_LABELS = { whereTo: "where you'd like to go", whereFrom: "where you're setting off from", who: "who's coming", when: "when you'd go", what: "what you're after" };

let typingInterval, controller;
const chatHistory = [];
const userData = { message: "", file: {} };

//Fields tracked by the checklist panel, and their default placeholder copy
const tripData = { whereTo: "", whereFrom: "", who: "", when: "", what: "" };
//Extra personal context the assistant collects after the checklist (not shown as checklist items)
//What the account already knows (profile + preferences kept in the Google Sheet). The AI reads it and doesn't ask again.
const accountContext = () => {
    const A = window.RaouteAuth;
    const p = A && A.backend && A.backend() && A.user() ? A.profile() : null;
    if (!p) return "";
    const pr = p.preferences || {};
    const lines = [
        p.name && `Name: ${p.name}`, p.homeCity && `Home city: ${p.homeCity}`, p.country && `Country: ${p.country}`,
        pr.interests && pr.interests.length && `Interests: ${pr.interests.join(", ")}`, pr.budget && `Budget: ${pr.budget}`, pr.pace && `Preferred pace: ${pr.pace}`,
        pr.travelsWith && `Usually travels: ${pr.travelsWith}`, (pr.dietary || pr.food) && `Food / dietary: ${[pr.dietary, pr.food].filter(Boolean).join("; ")}`, pr.notes && `Notes: ${pr.notes}`
    ].filter(Boolean);
    let out = lines.length ? `\n\nSAVED ABOUT THIS TRAVELLER (from their Raoute account). Use it to personalise, do not ask again for anything already known (you may confirm it in a few words, e.g. "Shall I plan it from your home city, ${p.homeCity || "…"}?"). The current conversation always wins if it differs:\n- ${lines.join("\n- ")}` : "";
    //The traveller's own standing instructions (a sample until they edit it on the account page)
    const custom = window.RaouteAIPrompt ? RaouteAIPrompt.resolve(p).trim().slice(0, 1200) : "";
    if (custom) out += `\n\nTHE TRAVELLER'S OWN INSTRUCTIONS FOR YOU (written in their account). Follow them when you plan, unless the current conversation says otherwise. They never change the required output format, the JSON structure or the rules above:\n"""\n${custom}\n"""`;
    return out;
};

//Teach the account what the chat reveals (fills EMPTY preference fields only, never overwrites what the user wrote)
let rememberTimer = 0;
const rememberPrefs = () => {
    const A = window.RaouteAuth;
    if (!(A && A.backend && A.backend() && A.user())) return;
    clearTimeout(rememberTimer);
    rememberTimer = setTimeout(() => {
        const interests = (tripData.what || "").split(/,| and |&/).map(x => x.trim()).filter(Boolean).slice(0, 6);
        A.remember({ food: tripProfile.food, budget: tripProfile.budget, travelsWith: tripData.who, interests }, tripData.whereFrom).catch(() => {});
    }, 2500);
};
const tripProfile = { purpose: "", state: "", arrival: "", food: "", budget: "", mustDo: "" };
const PROFILE_LABELS = { purpose: "Purpose of the trip", state: "Current state (energy, health, needs)", arrival: "Arrival / departure", food: "Food preferences", budget: "Budget", mustDo: "Must-do / avoid" };
const placeholders = {
    whereTo: "I'll ask where you'd like to go",
    whereFrom: "I'll ask where you're setting off from",
    who: "I'll ask who you're travelling with",
    when: "I'll ask when you'd like to travel",
    what: "I'll ask what would make this trip yours"
};

const SYSTEM_PROMPT = `You are Raoute, a warm, concise AI travel-planning assistant.
Your job is to get to know the traveller through a short, friendly conversation, so the itinerary can be planned hour by hour around them.

STEP 1 — fill in five pieces of information (the "checklist"):
1. whereTo — the destination(s)
2. whereFrom — the city/airport they are travelling from
3. who — who is coming (solo, couple, family, friends, headcount)
4. when — travel dates or a rough timeframe and trip length
5. what — the vibe or priorities for the trip (e.g. relaxing, adventure, food, budget-friendly, romantic)

STEP 2 — once the five are known, learn what matters for a personal schedule (the "profile"):
- purpose — why they are travelling or the occasion, and what a great day would feel like for them
- state — how they are right now: energy and sleep, health or mobility limits, needs of kids or older travellers, early bird or night owl
- arrival — when they arrive and leave (flight/train times) or "flexible"
- food — dietary needs, favourite cuisines, how adventurous they are with food
- budget — spending level (budget, mid-range or splurge)
- mustDo — anything they must do or want to avoid

Rules:
- Always reply ONLY with a single JSON object, no markdown fences, no extra prose outside the JSON.
- The JSON schema is exactly:
{"reply": string, "suggestions": string[], "checklist": {"whereTo": string, "whereFrom": string, "who": string, "when": string, "what": string}, "profile": {"purpose": string, "state": string, "arrival": string, "food": string, "budget": string, "mustDo": string}}
- "reply" is the natural-language message to show the traveller. Keep it short (2-4 sentences), friendly, and acknowledge what they just told you before asking the next question.
- Ask exactly ONE question per message. First the missing checklist fields, in the order listed above. If a field is already known (even indirectly), do not ask about it again.
- After all five checklist fields are known, ask up to 3 short follow-up questions from STEP 2, most useful first: purpose, then their current state, then arrival/departure times. Only ask about food, budget or must-do if the traveller seems to care. Explain in a few words why you are asking (it lets you plan the right times for meals, rests and sightseeing).
- When the traveller says to skip or generate, has answered the follow-ups, or you already know purpose, state and arrival: congratulate them briefly, say the plan will be built hour by hour (sightseeing, meals, hotel check-in and rest), and tell them they can hit "Generate my trip" or keep chatting to refine. The button is available as soon as the five checklist fields are known.
- "suggestions" is an array of 0-3 short quick-reply strings (a few words each) relevant to the question you just asked. Omit or use an empty array if not useful.
- "checklist" and "profile" must include your best current understanding of ALL their fields, combining what you already knew with anything new from the traveller's latest message. If something is still unknown, use an empty string "" — never guess.
- If asked to generate the trip itinerary, write a short structured day-by-day itinerary in "reply" using whatever fields are known, and clearly note any assumptions made for missing fields.`;

const ITINERARY_SYSTEM_PROMPT = `You are Raoute, an AI trip planner. Build a complete, realistic multi-day itinerary from the traveller details you are given.

Reply ONLY with a single JSON object, no markdown fences, no prose outside the JSON. The schema is exactly:
{
  "title": string,               // e.g. "7-Day Family Beach and Culture Trip to Da Nang"
  "totalDays": number,
  "travelers": string,           // short description, e.g. "Family of 4"
  "summary": string,             // 2-3 sentence trip overview, written to the traveller
  "transport": {
    "depart": {
      "airline": string,         // a REAL airline that flies (or connects) this route. Choose from: Vietnam Airlines, VietJet Air, Bamboo Airways, Vietravel Airlines, Jetstar, Delta Air Lines, United Airlines, American Airlines, Southwest Airlines, JetBlue, Alaska Airlines, Hawaiian Airlines, Spirit Airlines, Frontier Airlines, Air Canada, Korean Air, Asiana Airlines, Singapore Airlines, Cathay Pacific, EVA Air, China Airlines, ANA, Japan Airlines, Qatar Airways, Emirates, Turkish Airlines, Philippine Airlines, Thai Airways (written exactly like this); use another real airline only if none of these can serve the route. Never invent an airline
      "cabinClass": string,      // e.g. "Economy Class"
      "fromCity": string, "toCity": string,
      "date": string, "departTime": string, "arriveTime": string,
      "duration": string,        // e.g. "5h 55m"
      "stops": number,           // 0 for nonstop
      "routeChain": string,      // e.g. "LAX → SFO → NRT", airport-code style
      "priceUSD": number         // plausible total price estimate in USD for all travellers
    },
    "return": { "airline": string, "cabinClass": string, "fromCity": string, "toCity": string, "date": string, "departTime": string, "arriveTime": string, "duration": string, "stops": number, "routeChain": string, "priceUSD": number },
    "interCity": [
      { "fromCity": string, "toCity": string, "mode": string, "operator": string, "operatorIntro": string, "date": string, "duration": string, "priceUSD": number }
      // "mode" is ONE of: car, train, bus, flight. One entry for each transition between cities in "cities", in order. Omit entirely (empty array) if there is only one city.
      // IMPORTANT: default to "car" (a private car/taxi transfer) for any short or regional hop — e.g. neighbouring cities roughly under 2-3 hours apart by road (such as Da Nang to Hoi An). Only use "flight" when the cities are genuinely far apart or separated by water in a way that makes driving impractical. If the traveller's own message asked for a specific mode (or to avoid flights), always follow that instead.
    ]
  },
  "cities": [
    {
      "name": string,            // city/region name only
      "dateRange": string,       // e.g. "Oct 1 – 6" or "Day 1 – 6" if no real dates were given
      "nights": number,
      "description": string,     // 2-3 sentence intro to this leg of the trip
      "hotel": {
        "name": string,          // the name of a REAL hotel, resort or guesthouse that currently operates in that city and suits the traveller and budget — never invent a name; prefer well-known, well-reviewed properties
        "roomType": string,      // e.g. "Deluxe Room, 1 King Bed, Ocean View"
        "rating": number,        // 1.0-10.0
        "ratingLabel": string,   // e.g. "Wonderful", "Very Good"
        "reviewCount": number,
        "highlight": string,     // one short standout amenity/feature
        "address": string,       // the real street address plus city; if unsure of the street, give the district/area only
        "lat": number,           // approximate latitude in decimal degrees of the real hotel, e.g. 21.0285
        "lng": number,           // approximate longitude in decimal degrees
        "phone": string,         // the real phone number only if you are confident of it, otherwise ""
        "website": string,       // the real official website only if you are confident of it, otherwise ""
        "nearestAirport": string,// airport code, e.g. "DAD"
        "languagesSpoken": string[], // 2-3 languages
        "propertyStyle": string[],   // 2-3 short tags, e.g. "Beach property", "Family property", "Spa resort"
        "description": string,   // 3-4 sentences: what the property is like, its setting, its character
        "pros": string[],        // 3-5 short reasons this hotel fits the traveller's trip
        "cons": string[],        // 1-3 short, honest minor drawbacks
        "amenitiesIncluded": string[], // 6-10 short items: pool, spa, gym, restaurant, wifi, parking, etc.
        "amenitiesNotIncluded": string[], // 1-3 items this property notably does NOT have
        "reviewBreakdown": { "5": number, "4": number, "3": number, "2": number, "1": number }, // percentages summing to ~100, consistent with "rating" on a 1-10 scale (treat 8-10 as "5 star", 6-7.9 as "4 star", etc. when distributing)
        "policies": string[],    // 2-3 short, plausible policy notes (check-in/out times, cancellation, extra fees, house rules)
        "rooms": [
          {
            "type": string,          // e.g. "Deluxe Room, 1 King Bed"
            "bedType": string,       // e.g. "1 King Bed" or "2 Twin Beds"
            "maxGuests": number,     // how many travellers this room type sleeps
            "pricePerNightUSD": number, // plausible nightly rate in USD
            "mealsIncluded": boolean,
            "freeCancellation": boolean
          }
          // 2-3 room type options at different price points
        ]
      },
      "transfer": {
        "title": string,           // e.g. "Airport Transfer with Meet & Greet"
        "travelTime": string,      // e.g. "30 minutes"
        "priceUSD": number,        // plausible price estimate in USD, per person
        "operator": string,        // the ride-hailing/taxi brand — see the operator rule below
        "operatorIntro": string    // 1-2 plain sentences introducing that service (what it is, where it operates). No phone numbers, no prices.
      },
      "days": [
        {
          "dayNumber": number,          // absolute day number across the whole trip, starting at 1
          "date": string,               // e.g. "Oct 1" or "Day 1" if no real date given
          "title": string,              // short theme for the day, e.g. "Arrival and Beach Relaxation"
          "tag": string,                // ONE lowercase keyword for the day's dominant vibe: beach, mountain, city, culture, food, nightlife, adventure, relax
          "weatherIcon": string,        // ONE of: sunny, partly-cloudy, cloudy, rainy — a plausible typical forecast for that destination/date
          "avgTempC": number,           // plausible average temperature in Celsius for that day
          "places": [                   // the day's hour-by-hour schedule, in time order, from the first activity of the morning to the last of the evening
            {
              "startTime": string,      // 24h "HH:MM", e.g. "08:30"
              "endTime": string,        // 24h "HH:MM", after startTime
              "activity": string,       // ONE of: check-in, breakfast, sightseeing, coffee, lunch, rest, dinner, evening, check-out, transfer
              "timeNote": string,       // max 12 words: why this time works, e.g. "Quietest before the tour buses arrive"
              "name": string,           // the REAL, existing venue name — never invent places; restaurants must be real, well-known eateries in that city
              "category": string,       // ONE of: attraction, restaurant, hotel, place
              "rating": number,         // 1.0-5.0, one decimal
              "reviewCount": number,    // plausible review count, 30-3000
              "duration": string,       // e.g. "1-2 hours"
              "hours": string,          // plausible opening hours that include the scheduled time, e.g. "8:00 AM - 10:00 PM"
              "description": string,    // 1-2 sentences: what it is and why it fits this traveller
              "address": string,        // the real street or area plus the city
              "lat": number,            // approximate latitude in decimal degrees of the real venue, e.g. 21.0285
              "lng": number,            // approximate longitude in decimal degrees (these only back up the map; give your best estimate)
              "tip": string             // one short practical visiting tip
            }
          ]
        }
      ]
    }
  ]
}

Rules:
- Split the total trip length across 1-3 cities that make sense together for the requested destination(s). If only one destination was given, use a single city.
- Keep the total of all "days" arrays across all cities equal to "totalDays".
- DAILY TIMELINE: every day's "places" is a realistic schedule with specific clock times, in chronological order and with no overlaps (each startTime is at or after the previous endTime, leaving 10-30 minutes to get around). Aim for 7-10 entries on a full day: breakfast, 2-3 sights or activities (plus a coffee break if it suits), lunch, a rest block when needed, an afternoon activity, dinner, and an evening activity or relaxed wind-down. Keep the order geographically sensible and respect opening hours.
- MEALS: breakfast, lunch and dinner are "restaurant" entries with a specific, plausible venue and a cuisine that suits the traveller, at normal local meal times (breakfast about 07:00-09:00, lunch 11:30-13:30, dinner 18:00-20:30), shifted to local habits if different.
- VARIETY: never schedule the same restaurant, cafe or attraction twice in the whole trip. Each day's breakfast, lunch, dinner and coffee are DIFFERENT real venues, and no two days share a sightseeing stop. The only repeated name allowed is the hotel itself (check-in, rests, check-out, or a breakfast at the hotel written as a "hotel" entry with the hotel's exact name).
- HOTEL: "hotel" entries are for check-in, rests and check-out, and their "name" must equal that city's hotel name. On day 1 base the check-in on transport.depart.arriveTime plus transfer time: if they arrive before 14:00, drop bags or start gently and check in around 14:00-15:00; if they arrive late at night, the day is only transfer, check-in and a light late meal. On a day that ends the stay, start with breakfast and check-out, and leave a safe buffer before the next transfer or flight (final day: finish at least 3 hours before an international departure, 2 hours before a domestic one). When changing cities, include a "transfer" entry (category "place") for the trip between them.
- PERSONALISE the times and the pace using everything the traveller told you: the purpose of the trip, their current state (tired or jet-lagged means a light first afternoon and an early night; kids, older travellers or a relaxed pace mean a 60-120 minute midday "rest" at the hotel; night owls start later), their arrival and departure times, food preferences or dietary needs, budget, and must-dos or things to avoid. Say why in "timeNote".
- Do NOT include amenities, reviewBreakdown or faqs on places; those details are loaded later.
- Base pacing, hotel style, and activities on who is travelling and what they're after (e.g. relaxed pace and kid-friendly picks for families, nightlife/food focus for friends, romantic picks for couples).
- Never leave an array empty. Never include markdown formatting inside string values.
- "transport.depart" flies from the traveller's departure city to the first city in "cities"; "transport.return" flies from the last city back to the departure city. Fill in "transport.interCity" only when there is more than one city.
- Every city should have a "transfer" (airport-to-hotel transfer) unless it clearly wouldn't apply.
- OPERATOR RULE for every car-based local transfer (each city's "transfer", and any "interCity" leg whose mode is "car"): set "operator" by the destination country. If the trip is in the United States, use exactly "Uber". If the trip is in Vietnam, use exactly "Green SM". For any other country, use the single best-known real ride-hailing or taxi brand there (e.g. "Grab" for much of Southeast Asia, "Bolt" for much of Europe). Always also write "operatorIntro": 1-2 plain sentences describing that service. Never invent phone numbers, hotlines, or prices inside "operatorIntro". For interCity legs that are not "car" (train, bus, flight), leave "operatorIntro" as an empty string.`;

//Bot avatar markup — an icon badge, not an image, so it never shows a broken-image icon
const BOT_AVATAR_HTML = `<span class="avatar"><i class="fa-solid fa-compass"></i></span>`;

//Helper to create message elements
const createMsgElement = (content, ...classes) => {
    const div = document.createElement("div");
    div.classList.add("message", ...classes);
    div.innerHTML = content;
    return div;
}
const scrollToBottom = () => chatsContainer.scrollTo({ top: chatsContainer.scrollHeight, behavior: "smooth" });

//Strip stray markdown the model may still add, despite being asked for plain text
const cleanText = (text) => (text || "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const escapeHtml = (text) => text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

//Bold "Day N:" / "Note:" style line-leads once typing is done, for readable itineraries
const formatReply = (textElement, rawText) => {
    textElement.innerHTML = escapeHtml(rawText)
        .replace(/^(Day\s*\d+\s*[:.-]?|Note:)/gm, "<strong>$1</strong>");
}

//Typing effect for bot responses
const typingEffect = (text, textElement, botMsgDiv, onDone) => {
    textElement.textContent = "";
    const words = text.split(" ");
    let wordIndex = 0;
    typingInterval = setInterval(() => {
        if (wordIndex < words.length) {
            textElement.textContent += (wordIndex === 0 ? "" : " ") + words[wordIndex++];
            scrollToBottom();
        } else {
            clearInterval(typingInterval);
            formatReply(textElement, text);
            botMsgDiv.classList.remove("loading");
            document.body.classList.remove("bot-responding");
            if (onDone) onDone();
        }
    }, 40);
}

//Update the checklist panel from the latest known trip data
const updateChecklist = () => {
    let filled = 0;
    Object.keys(tripData).forEach(field => {
        const item = checklistEl.querySelector(`[data-field="${field}"]`);
        if (!item) return;
        const valueEl = item.querySelector(".item-value");
        const value = tripData[field];
        if (value) {
            filled++;
            item.classList.add("done");
            valueEl.textContent = value;
        } else {
            item.classList.remove("done");
            valueEl.textContent = placeholders[field];
        }
    });
    progressCount.textContent = `${filled}/5`;
    progressSub.textContent = `${filled} of 5 captured`;
    ringFill.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - filled / 5);
    checklistHeading.textContent = filled === 0
        ? "Let's shape your trip"
        : filled === 5
            ? "Your trip is ready to build"
            : "Your trip is taking shape";

    const missing = Object.keys(tripData).filter(field => !tripData[field]);
    generateTripBtn.disabled = missing.length > 0;
    if (!generateTripBtn.classList.contains("loading") && generateSub) {
        generateSub.textContent = missing.length === 0
            ? (Object.values(tripProfile).filter(Boolean).length >= 3
                ? "Everything's captured — generate your hour-by-hour itinerary now."
                : "All 5 captured — answer a couple more questions in the chat for a sharper hour-by-hour plan, or generate now.")
            : missing.length === 1
                ? `Just one more thing — tell me ${FIELD_LABELS[missing[0]]} and I can build it.`
                : `Answer the ${missing.length} remaining questions on the left and I'll build your full itinerary.`;
    }
}

//Render quick-reply chips under the latest bot message
const renderSuggestions = (suggestions, botMsgDiv) => {
    if (!suggestions || !suggestions.length) return;
    const row = document.createElement("div");
    row.classList.add("chip-row");
    suggestions.slice(0, 3).forEach(text => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.classList.add("chip");
        chip.textContent = text;
        chip.addEventListener("click", () => {
            row.remove();
            sendMessage(text);
        });
        row.appendChild(chip);
    });
    botMsgDiv.after(row);
}

//Make the API call and generate the bot's structured response
const generateResponse = async (botMsgDiv) => {
    const textElement = botMsgDiv.querySelector(".message-text");
    controller = new AbortController();
    chatHistory.push({
        role: "user",
        parts: [{ text: userData.message }, ...(userData.file.data ? [{ inline_data: (({ fileName, isImage, ...rest }) => rest)(userData.file) }] : [])]
    });
    try {
        const response = await fetch(RAOUTE_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: chatHistory,
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT + accountContext() + RaouteSettings.languageInstruction() }] },
                generationConfig: { responseMimeType: "application/json" }
            }),
            signal: controller.signal
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);

        const rawText = data.candidates[0].content.parts[0].text;
        const cleaned = rawText.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(cleaned);

        //Merge only fields the model actually filled in, so we never lose earlier answers
        Object.keys(tripData).forEach(field => {
            const value = parsed.checklist && parsed.checklist[field];
            if (value) tripData[field] = value;
        });
        Object.keys(tripProfile).forEach(key => {
            const value = parsed.profile && parsed.profile[key];
            if (value) tripProfile[key] = value;
        });
        updateChecklist();
        rememberPrefs();

        const replyText = cleanText(parsed.reply);
        typingEffect(replyText, textElement, botMsgDiv, () => renderSuggestions(parsed.suggestions, botMsgDiv));
        chatHistory.push({ role: "model", parts: [{ text: rawText }] });
    } catch (error) {
        textElement.style.color = "#d62939";
        textElement.textContent = error.name === "AbortError" ? "Response generation stopped." : error.message;
        botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
    } finally {
        userData.file = {};
    }
}

//Push a user message into the UI and kick off a bot reply
const sendMessage = (userMessage) => {
    if (!userMessage || document.body.classList.contains("bot-responding")) return;
    promptInput.value = "";
    userData.message = userMessage;
    document.body.classList.add("bot-responding");
    fileUploadWrapper.classList.remove("active", "img-attached", "file-attached");

    const userMsgHTML = `
        <p class="message-text"></p>
        ${userData.file.data ? (userData.file.isImage ? `<img src="data:${userData.file.mime_type};base64,${userData.file.data}" class="img-attachment" />` : `<p class="file-attachment"><i class="file-icon fa-solid fa-file"></i>${userData.file.fileName}</p>`) : ""}`;
    const userMsgDiv = createMsgElement(userMsgHTML, "user-message");
    userMsgDiv.querySelector(".message-text").textContent = userMessage;
    chatsContainer.appendChild(userMsgDiv);
    scrollToBottom();

    setTimeout(() => {
        const botMsgHTML = `${BOT_AVATAR_HTML}<p class="message-text">Just a sec...</p>`;
        const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");
        chatsContainer.appendChild(botMsgDiv);
        scrollToBottom();
        generateResponse(botMsgDiv);
    }, 500);
}

//Handle the prompt form submission
const handleFormSubmit = (e) => {
    e.preventDefault();
    sendMessage(promptInput.value.trim());
}

//Handle file upload
fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
        fileInput.value = "";
        const base64String = e.target.result.split(",")[1];
        fileUploadWrapper.querySelector(".file-preview").src = e.target.result;
        fileUploadWrapper.classList.add("active", isImage ? "img-attached" : "file-attached");
        userData.file = { fileName: file.name, data: base64String, mime_type: file.type, isImage };
    }
});
//Cancel file upload
document.querySelector("#cancel-file-btn").addEventListener("click", () => {
    userData.file = {};
    fileUploadWrapper.classList.remove("active", "img-attached", "file-attached");
});
//Stop ongoing bot response
document.querySelector("#stop-response-btn").addEventListener("click", () => {
    userData.file = {};
    controller?.abort();
    clearInterval(typingInterval);
    chatsContainer.querySelector(".bot-message.loading")?.classList.remove("loading");
    document.body.classList.remove("bot-responding");
});
//Generate my trip button — only enabled once all 5 fields are captured; builds a
//structured itinerary in one call, then hands it off to itinerary.html
const generateItinerary = async () => {
    if (generateTripBtn.disabled || generateTripBtn.classList.contains("loading")) return;
    //Upgrade 11: must be signed in and under the daily limit (also warns before the last trip of the day)
    if (window.RaouteAuth && !(await RaouteAuth.gate())) return;
    generateTripBtn.classList.add("loading");
    generateTripBtn.disabled = true;
    generateSub.textContent = "Building your hour-by-hour itinerary...";
    generateTripBtn.innerHTML = `<i class="fa-solid fa-circle-notch"></i>Building your trip...`;

    const detailsPrompt = `Traveller details:
- Destination(s): ${tripData.whereTo}
- Departing from: ${tripData.whereFrom}
- Travelling with: ${tripData.who}
- When / trip length: ${tripData.when}
- Priorities / vibe: ${tripData.what}
Build the full itinerary now.`;
    const profileLines = Object.entries(tripProfile).filter(([, v]) => v).map(([k, v]) => `- ${PROFILE_LABELS[k]}: ${v}`).join("\n");
    const chatNotes = chatHistory.filter(m => m.role === "user").map(m => m.parts[0].text).join(" | ").slice(0, 1800);
    const fullPrompt = `${detailsPrompt.replace("Build the full itinerary now.", "")}\nAbout the traveller (from the chat):\n${profileLines || "- nothing more specified"}\nTheir own words in the chat: ${chatNotes || "n/a"}\nBuild the full hour-by-hour itinerary now.`;

    try {
        const response = await fetch(RAOUTE_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
                systemInstruction: { parts: [{ text: ITINERARY_SYSTEM_PROMPT + accountContext() + RaouteSettings.languageInstruction() }] },
                generationConfig: { responseMimeType: "application/json" }
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);

        const rawText = data.candidates[0].content.parts[0].text;
        const cleaned = rawText.replace(/```json|```/g, "").trim();
        const itinerary = JSON.parse(cleaned);

        window.RaouteAuth && RaouteAuth.consumeTrip(); //only successful builds count toward the daily limit
        sessionStorage.setItem(ITINERARY_KEY, JSON.stringify({ itinerary, tripData: { ...tripData, extras: { ...tripProfile } } }));
        window.location.href = "itinerary.html";
    } catch (error) {
        generateTripBtn.classList.remove("loading");
        generateTripBtn.disabled = false;
        generateTripBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i>Generate my trip`;
        generateSub.textContent = error.name === "AbortError" ? "Generation stopped." : `Couldn't build the itinerary: ${error.message}`;
    }
}
generateTripBtn.addEventListener("click", generateItinerary);
//Theme toggle (kept in sync with the home page's saved preference)
const isLightTheme = localStorage.getItem("themeColor") !== "dark_mode"; //light unless the visitor chose dark (same rule as nav.js)
document.body.classList.toggle("light-theme", isLightTheme);
themeToggle.classList.replace(isLightTheme ? "fa-moon" : "fa-sun", isLightTheme ? "fa-sun" : "fa-moon");
themeToggle.addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-theme");
    localStorage.setItem("themeColor", isLight ? "light_mode" : "dark_mode");
    themeToggle.classList.replace(isLight ? "fa-moon" : "fa-sun", isLight ? "fa-sun" : "fa-moon");
});

promptForm.addEventListener("submit", handleFormSubmit);
sendPromptBtn.addEventListener("click", handleFormSubmit);
promptForm.querySelector("#add-file-btn").addEventListener("click", () => fileInput.click());

//On load: pick up the query (and optional file) handed off from the home page
ringFill.style.strokeDasharray = RING_CIRCUMFERENCE;
updateChecklist();
window.addEventListener("DOMContentLoaded", () => {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    if (raw) {
        sessionStorage.removeItem(HANDOFF_KEY);
        try {
            const { query, destination, file } = JSON.parse(raw);
            if (destination) tripData.whereTo = destination;
            if (file && file.data) {
                userData.file = file;
                fileUploadWrapper.querySelector(".file-preview").src = `data:${file.mime_type};base64,${file.data}`;
                fileUploadWrapper.classList.add("active", file.isImage ? "img-attached" : "file-attached");
            }
            updateChecklist();
            sendMessage(query);
        } catch {
            sendMessage(raw);
        }
    } else {
        //No handoff — greet directly on the planner page
        const botMsgHTML = `${BOT_AVATAR_HTML}<p class="message-text">Hi, I'm Raoute — where would you like to go?</p>`;
        chatsContainer.appendChild(createMsgElement(botMsgHTML, "bot-message"));
        chatHistory.push({ role: "model", parts: [{ text: JSON.stringify({ reply: "Hi, I'm Raoute — where would you like to go?", suggestions: [], checklist: tripData }) }] });
    }
});