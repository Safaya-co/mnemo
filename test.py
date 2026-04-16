from google import genai
from dotenv import load_dotenv
import os

load_dotenv(dotenv_path=".env")  # Charger les variables d'environnement depuis .env
gemini_api_key = os.getenv("GEMINI_API_KEY")
if not gemini_api_key:
    raise ValueError("GEMINI_API_KEY n'est pas défini dans les variables d'environnement.")
else:
    print("GEMINI_API_KEY {} chargé avec succès.".format(gemini_api_key[:5] + "..." + gemini_api_key[-5:]))
# The client gets the API key from the environment variable `GEMINI_API_KEY`.
client = genai.Client()

response = client.models.generate_content(
    model="gemini-3-flash-preview", contents="Explain how AI works in a few words"
)
print(response.text)