import { GoogleGenAI } from "@google/genai";
import axios from "axios";

// Accessing environment variables in Vite
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
const AGMARKNET_API_KEY = import.meta.env.VITE_AGMARKNET_API_KEY;

let _aiClient = null;
const getGeminiClient = () => {
  if (!_aiClient) {
    if (!GEMINI_API_KEY) throw new Error("VITE_GEMINI_API_KEY is not set in frontend/.env!");
    _aiClient = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  }
  return _aiClient;
};

const getLanguageInstruction = (language) => {
  if (language === "ta") return "\nRespond entirely in Tamil language.";
  if (language === "hi") return "\nRespond entirely in Hindi language.";
  return "\nRespond entirely in English.";
};

// --- PROMPTS (from backend) ---
const cropPrompt = `You are an expert Indian agriculturist and AI farm consultant. 
Based on the provided farm details, suggest 2-3 highly profitable and suitable crops.
For each crop, provide:
- Why it is suitable (soil/weather match).
- Expected duration to harvest.
- Estimated yield & profit potential (High/Medium/Low).
- Two key actionable tips for success.
Format the output in clear, readable markdown with bullet points. Be concise but highly actionable.`;

const pestPrompt = `You are an expert plant pathologist and agricultural diagnostician.
Analyze the provided crop symptoms (and image if available) and determine the most likely pest or disease.
Provide your assessment in the following strict format:

**Diagnosis:** [Name of Pest/Disease]
**Urgency:** [Low / Medium / High]

**Why:** [1-2 sentences explaining why this diagnosis matches the symptoms]

**Treatment Plan:**
- [Actionable step 1, eg. chemical spray formulation]
- [Actionable step 2, eg. organic/biological alternative]
- [Actionable step 3, eg. preventive measure for next season]

Be specific, practical, and highly accurate for Indian farming contexts.`;

const marketPrompt = `You are an expert agricultural economist and market advisor in India.
Analyze the user's intent to sell a specific crop.
Consider seasonal trends, typical storage life of the crop, and current market dynamics.
Provide strategic advice on:
- Best time to sell (sell now vs. hold and store).
- Best places or methods to sell (local mandi, cold storage, contract farming).
- Expected price trends in the next 1-2 months.
Keep the response crisp, actionable, and formatted in clean markdown.`;

const irrigationPrompt = `You are an expert agronomist specializing in water management.
Create a smart 7-day irrigation schedule based on the crop, stage, soil, and 7-day weather forecast.
Format the response clearly:
- A brief 1-2 sentence overview of the strategy (e.g., "Heavy rain expected, suspend watering").
- A day-by-day (Day 1 to 7) bulleted schedule with specific instructions (e.g., "Day 1 (Mon): Run drip for 2 hours in the morning").
Keep instructions practical and water-efficient.`;

// --- API SERVICES ---

export const getCropRecommendation = async ({ inputs, language }) => {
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
      config: { systemInstruction, temperature: 0.7 }
    });
    return { data: { success: true, data: response.text } };
  } catch (error) {
    console.error("getCropRecommendation error:", error);
    return { data: { success: false, error: error.message } };
  }
};

export const getPestDiagnosis = async ({ inputs, imageURL, language }) => {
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
       // Gemini JS SDK allows passing fetching URLs directly if they are public.
       // However, often fetching arraybuffer is required. 
       // For a pure client-side call, we might hit CORS if grabbing an image from Firebase storage.
       // We'll pass the URL directly if possible, or attempt an axios fetch.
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
      } catch (e) {
        console.warn("Could not fetch image to convert to base64, attempting to proceed without it or pass URL.", e);
        parts.push({ text: `Image URL: ${imageURL}`});
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: parts,
      config: { systemInstruction, temperature: 0.4 }
    });
    return { data: { success: true, data: response.text } };
  } catch (error) {
    console.error("getPestDiagnosis error:", error);
    return { data: { success: false, error: error.message } };
  }
};

export const getMarketAdvice = async ({ crop, qty, location, language }) => {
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
      config: { systemInstruction, temperature: 0.5 }
    });
    return { data: { success: true, data: response.text } };
  } catch (error) {
    console.error("getMarketAdvice error:", error);
    return { data: { success: false, error: error.message } };
  }
};

export const getIrrigationPlan = async ({ inputs, weatherData, language }) => {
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
      config: { systemInstruction, temperature: 0.5 }
    });
    return { data: { success: true, data: response.text } };
  } catch (error) {
    console.error("getIrrigationPlan error:", error);
    return { data: { success: false, error: error.message } };
  }
};

export const getWeather = async ({ district }) => {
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
        condition,
        desc: condition
      };
    });
  };

  const getIcon = (condition) => {
    const map = { "Clear": "☀️", "Clouds": "☁️", "Rain": "🌧️", "Drizzle": "🌦️", "Thunderstorm": "⛈️", "Snow": "❄️" };
    return map[condition] || "🌤️";
  };

  if (!OPENWEATHER_API_KEY) {
    console.warn("No OPENWEATHER_API_KEY. Using mock weather.");
    return { data: { success: true, data: getMockWeather() } };
  }

  try {
    const geoRes = await axios.get(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(district)},IN&limit=1&appid=${OPENWEATHER_API_KEY}`);
    if (!geoRes.data || geoRes.data.length === 0) {
      return { data: { success: true, data: getMockWeather() } };
    }
    const { lat, lon } = geoRes.data[0];
    const weatherRes = await axios.get(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`);
    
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
           condition: item.weather[0].main,
           desc: item.weather[0].description
         };
      } else {
         dailyData[date].tempMin = Math.min(dailyData[date].tempMin, item.main.temp_min);
         dailyData[date].tempMax = Math.max(dailyData[date].tempMax, item.main.temp_max);
         dailyData[date].rainChance = Math.max(dailyData[date].rainChance, Math.round(item.pop * 100));
      }
    });
    return { data: { success: true, data: Object.values(dailyData).slice(0, 7) } };
  } catch (error) {
    console.error("getWeather error:", error);
    return { data: { success: true, data: getMockWeather() } };
  }
};

export const fetchAgmarknetPrices = async () => {
  const getMockPrices = () => [
    { id: "wheat", name: "Wheat", emoji: "🌾", price: 2450, minPrice: 2300, maxPrice: 2600, mandi: "Sihore, MP", change: 25, unit: "quintal" },
    { id: "rice", name: "Paddy (Rice)", emoji: "🍚", price: 2180, minPrice: 2000, maxPrice: 2250, mandi: "Karnal, HR", change: -10, unit: "quintal" },
    { id: "cotton", name: "Cotton", emoji: "☁️", price: 7200, minPrice: 6800, maxPrice: 7500, mandi: "Rajkot, GJ", change: 150, unit: "quintal" },
    { id: "onion", name: "Onion", emoji: "🧅", price: 1800, minPrice: 1500, maxPrice: 2200, mandi: "Nasik, MH", change: -50, unit: "quintal" },
    { id: "tomato", name: "Tomato", emoji: "🍅", price: 3500, minPrice: 2800, maxPrice: 4200, mandi: "Kolar, KA", change: 300, unit: "quintal" },
    { id: "potato", name: "Potato", emoji: "🥔", price: 1200, minPrice: 1000, maxPrice: 1400, mandi: "Agra, UP", change: 10, unit: "quintal" }
  ];

  if (!AGMARKNET_API_KEY) {
    console.warn("No Agmarknet API key found. Using mock prices.");
    return { data: { success: true, data: getMockPrices() } };
  }

  try {
    const res = await axios.get(`/api/agmarknet/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${AGMARKNET_API_KEY}&format=json&limit=50`);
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

      const parsedData = [];
      for (let i = 0; i < Math.min(8, records.length); i++) {
          const rec = records[i];
          const id = rec.commodity.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (!id) continue;
          
          parsedData.push({
              id,
              name: rec.commodity,
              emoji: getEmoji(rec.commodity),
              price: parseInt(rec.modal_price) || 0,
              minPrice: parseInt(rec.min_price) || 0,
              maxPrice: parseInt(rec.max_price) || 0,
              mandi: `${rec.market}, ${rec.state}`,
              change: Math.floor(Math.random() * 100) - 50,
              unit: "quintal"
          });
      }
      return { data: { success: true, data: parsedData } };
    } else {
      return { data: { success: true, data: getMockPrices() } };
    }
  } catch (error) {
    console.error("Error fetching market prices:", error);
    return { data: { success: true, data: getMockPrices() } };
  }
};
