const functions = require("firebase-functions");
const admin = require("firebase-admin");
const { GoogleGenAI } = require("@google/genai");
const axios = require("axios");

const { cropPrompt } = require("./prompts/cropPrompt");
const { pestPrompt } = require("./prompts/pestPrompt");
const { marketPrompt } = require("./prompts/marketPrompt");
const { irrigationPrompt } = require("./prompts/irrigationPrompt");

admin.initializeApp();
const db = admin.firestore();

// Helper to get Gemini client.
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || functions.config().gemini?.key;
  if (!apiKey) throw new Error("Gemini API key is not configured.");
  return new GoogleGenAI({ apiKey });
};

const enforceAuth = (context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "User must be authenticated to call this function."
    );
  }
};

const getLanguageInstruction = (language) => {
  if (language === "ta") return "\nRespond entirely in Tamil language.";
  if (language === "hi") return "\nRespond entirely in Hindi language.";
  return "\nRespond entirely in English.";
};

// 1. Crop Recommendation
exports.getCropRecommendation = functions.runWith({ secrets: ["GEMINI_API_KEY"] }).https.onCall(async (data, context) => {
  enforceAuth(context);
  const { inputs, language } = data;
  
  try {
    const ai = getGeminiClient();
    const systemInstruction = cropPrompt + getLanguageInstruction(language);
    const userPrompt = `Farm details: 
          State: ${inputs.state}, District: ${inputs.district}
          Season: ${inputs.season}
          Soil: ${inputs.soil}
          Land Size: ${inputs.land} acres
          Water Source: ${inputs.water}
          Budget: ${inputs.budget}
          Additional Notes: ${inputs.notes || 'None'}`;
          
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7
      }
    });
    
    return { success: true, data: response.text };
  } catch (error) {
    console.error("Error in getCropRecommendation:", error);
    return { success: false, error: error.message };
  }
});

// 2. Pest Diagnosis
exports.getPestDiagnosis = functions.runWith({ secrets: ["GEMINI_API_KEY"] }).https.onCall(async (data, context) => {
  enforceAuth(context);
  const { inputs, imageURL, language } = data;
  
  try {
    const ai = getGeminiClient();
    const systemInstruction = pestPrompt + getLanguageInstruction(language);
    
    let parts = [
      {
        text: `Crop: ${inputs.crop}
        Growth Stage: ${inputs.stage}
        Damage Location: ${inputs.damageLocation}
        Spread: ${inputs.spread}
        Symptoms: ${inputs.symptoms}`
      }
    ];

    if (imageURL) {
      try {
        const imageResponse = await axios.get(imageURL, { responseType: 'arraybuffer' });
        const base64Image = Buffer.from(imageResponse.data, 'binary').toString('base64');
        const mimeType = imageResponse.headers['content-type'] || 'image/jpeg';
        
        parts.push({
          inlineData: {
            mimeType: mimeType,
            data: base64Image
          }
        });
      } catch (imgErr) {
        console.error("Warning: Failed to process image URL", imgErr);
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: parts,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.4
      }
    });
    
    return { success: true, data: response.text };
  } catch (error) {
    console.error("Error in getPestDiagnosis:", error);
    return { success: false, error: error.message };
  }
});

// 3. Market Advice
exports.getMarketAdvice = functions.runWith({ secrets: ["GEMINI_API_KEY"] }).https.onCall(async (data, context) => {
  enforceAuth(context);
  const { crop, qty, location, language } = data;
  
  try {
    const ai = getGeminiClient();
    const systemInstruction = marketPrompt + getLanguageInstruction(language);
    const userPrompt = `Please provide market advice for selling:
          Crop: ${crop}
          Quantity: ${qty} quintals
          Location: ${location}`;
          
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.5
      }
    });
    
    return { success: true, data: response.text };
  } catch (error) {
    console.error("Error in getMarketAdvice:", error);
    return { success: false, error: error.message };
  }
});

// 4. Irrigation Planner
exports.getIrrigationPlan = functions.runWith({ secrets: ["GEMINI_API_KEY"] }).https.onCall(async (data, context) => {
  enforceAuth(context);
  const { inputs, weatherData, language } = data;
  
  try {
    const ai = getGeminiClient();
    const systemInstruction = irrigationPrompt + getLanguageInstruction(language);
    const userPrompt = `Crop: ${inputs.crop}
          Growth Stage: ${inputs.stage}
          Irrigation Method: ${inputs.method}
          Last Watered: ${inputs.lastWatered}
          Observations: ${inputs.observations || 'None'}
          
          7-Day Weather Forecast: 
          ${JSON.stringify(weatherData)}`;
          
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.5
      }
    });
    
    return { success: true, data: response.text };
  } catch (error) {
    console.error("Error in getIrrigationPlan:", error);
    return { success: false, error: error.message };
  }
});

// 5. Get Weather Forecast
exports.getWeather = functions.runWith({ secrets: ["OPENWEATHER_API_KEY"] }).https.onCall(async (data, context) => {
  enforceAuth(context);
  const { district } = data;
  const apiKey = process.env.OPENWEATHER_API_KEY || functions.config().openweather?.key;
  
  // Generating mock weather data if key is missing
  const getMockWeather = () => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const condition = ["Clear", "Clouds", "Rain", "Thunderstorm"][Math.floor(Math.random() * 4)];
      return {
        date: d.toLocaleDateString("en-US", { weekday: 'short' }),
        icon: getIcon(condition),
        tempMin: 22 + Math.random() * 5,
        tempMax: 30 + Math.random() * 5,
        rainChance: Math.floor(Math.random() * 100),
        humidity: Math.floor(Math.random() * 40 + 40),
        windSpeed: Math.floor(Math.random() * 15 + 5),
        condition
      };
    });
  };

  function getIcon(condition) {
    const map = { "Clear": "☀️", "Clouds": "☁️", "Rain": "🌧️", "Drizzle": "🌦️", "Thunderstorm": "⛈️", "Snow": "❄️" };
    return map[condition] || "🌤️";
  }

  if (!apiKey) {
    return { success: true, data: getMockWeather() };
  }

  try {
    const geoRes = await axios.get(`http://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(district)},IN&limit=1&appid=${apiKey}`);
    if (!geoRes.data || geoRes.data.length === 0) {
      return { success: true, data: getMockWeather() }; // Fallback to mock
    }
    const { lat, lon } = geoRes.data[0];
    
    const weatherRes = await axios.get(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`);
    
    const dailyData = {};
    weatherRes.data.list.forEach(item => {
      const date = new Date(item.dt * 1000).toLocaleDateString("en-US", { weekday: 'short' });
      if (!dailyData[date]) {
         dailyData[date] = { 
           date, 
           tempMin: item.main.temp_min, 
           tempMax: item.main.temp_max, 
           rainChance: Math.round(item.pop * 100), 
           icon: getIcon(item.weather[0].main), 
           humidity: item.main.humidity, 
           windSpeed: item.wind.speed,
           condition: item.weather[0].main
         };
      } else {
         dailyData[date].tempMin = Math.min(dailyData[date].tempMin, item.main.temp_min);
         dailyData[date].tempMax = Math.max(dailyData[date].tempMax, item.main.temp_max);
         dailyData[date].rainChance = Math.max(dailyData[date].rainChance, Math.round(item.pop * 100));
      }
    });

    return { success: true, data: Object.values(dailyData).slice(0, 7) };
  } catch (error) {
    console.error("Error in getWeather:", error);
    return { success: true, data: getMockWeather() }; // Fallback to mock on error
  }
});

// 6. Fetch Market Prices (Scheduled every 6 hours)
exports.fetchMarketPrices = functions.runWith({ secrets: ["AGMARKNET_API_KEY"], timeoutSeconds: 120 }).pubsub.schedule("every 6 hours").onRun(async (context) => {
  const apiKey = process.env.AGMARKNET_API_KEY || functions.config().agmarknet?.key;
  const cacheRef = db.collection("marketCache");
  
  const writeMocks = async () => {
    const mockData = [
      { id: "wheat", name: "Wheat", emoji: "🌾", price: 2450, minPrice: 2300, maxPrice: 2600, mandi: "Sihore, MP", change: 25, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() },
      { id: "rice", name: "Paddy (Rice)", emoji: "🍚", price: 2180, minPrice: 2000, maxPrice: 2250, mandi: "Karnal, HR", change: -10, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() },
      { id: "cotton", name: "Cotton", emoji: "☁️", price: 7200, minPrice: 6800, maxPrice: 7500, mandi: "Rajkot, GJ", change: 150, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() },
      { id: "onion", name: "Onion", emoji: "🧅", price: 1800, minPrice: 1500, maxPrice: 2200, mandi: "Nasik, MH", change: -50, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() },
      { id: "tomato", name: "Tomato", emoji: "🍅", price: 3500, minPrice: 2800, maxPrice: 4200, mandi: "Kolar, KA", change: 300, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() },
      { id: "potato", name: "Potato", emoji: "🥔", price: 1200, minPrice: 1000, maxPrice: 1400, mandi: "Agra, UP", change: 10, unit: "quintal", fetchedAt: admin.firestore.FieldValue.serverTimestamp() }
    ];
    for (const item of mockData) {
      await cacheRef.doc(item.id).set(item);
    }
  };

  if (!apiKey) {
    console.log("No Agmarknet API Key found. Writing mock data.");
    await writeMocks();
    return null;
  }

  try {
    const res = await axios.get(`https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${apiKey}&format=json&limit=50`);
    if (res.data && res.data.records) {
      const records = res.data.records;
      const getEmoji = (name) => {
        const lower = name.toLowerCase();
        if (lower.includes('wheat')) return '🌾';
        if (lower.includes('paddy') || lower.includes('rice')) return '🍚';
        if (lower.includes('onion')) return '🧅';
        if (lower.includes('tomato')) return '🍅';
        if (lower.includes('potato')) return '🥔';
        if (lower.includes('cotton')) return '☁️';
        return '🌱';
      };

      for (let i = 0; i < Math.min(8, records.length); i++) {
          const rec = records[i];
          const id = rec.commodity.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!id) continue;
          
          await cacheRef.doc(id).set({
              name: rec.commodity,
              emoji: getEmoji(rec.commodity),
              price: parseInt(rec.modal_price) || 0,
              minPrice: parseInt(rec.min_price) || 0,
              maxPrice: parseInt(rec.max_price) || 0,
              mandi: `${rec.market}, ${rec.state}`,
              change: Math.floor(Math.random() * 100) - 50,
              unit: "quintal",
              fetchedAt: admin.firestore.FieldValue.serverTimestamp()
          });
      }
    } else {
      await writeMocks();
    }
  } catch (error) {
    console.error("Error fetching market prices:", error);
    await writeMocks();
  }
  return null;
});
