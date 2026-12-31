import json
import os
import random
from datetime import datetime
from google import genai
from google.genai import types

# Nome do arquivo JSON que o seu site lê
ARQUIVO_JSON = "patches.json"

client = genai.Client()

PEDALEIRAS = {
    "Zoom G1 Four": (
        "Máximo 5 blocos na ordem livre (ex: Dinâmica -> Drive -> Amp -> Cab -> Mod -> Delay/Reverb). "
        "NUNCA ultrapasse 100% de DSP (Amps e Reverbs pesados somados a mais de 3 efeitos causam Process Overflow). "
        "Sempre inclua um bloco de Cab correspondente se usar um bloco de Amp. Use nomes reais de efeitos da Zoom G1 Four."
    ),
    "M-Vave Tank-G": (
        "Cadeia FIXA nesta ordem exata: Noise Gate -> Compressor -> Amp (9 modelos) -> EQ (Bass, Mid, Treble) -> "
        "Modulação (Chorus/Phaser/Tremolo) -> Delay -> Reverb -> IR (8 slots). Não altere a ordem."
    ),
    "Cuvave Cube Baby": (
        "Cadeia FIXA física nesta ordem exata: Overdrive/Distortion (Gain, Tone) -> Modulação (Chorus/Phaser) -> "
        "Delay (Time, Feedback, Mix) -> Reverb -> IR (slots 1 a 8 por último). "
        "Não possui bloco de Amp separado nem knob de Level no IR."
    )
}

CENARIOS = [
    {"estilo": "Forró / Arrocha", "funcao": "Base limpa com estalo (Single-coil) e brilho"},
    {"estilo": "Forró / Arrocha", "funcao": "Solo melódico encorpado com drive médio e delay"},
    {"estilo": "Worship", "funcao": "Base ambiente com drive leve, delay pontuado e reverb longo"},
    {"estilo": "Worship", "funcao": "Solo swell / lead atmosférico com bastante ambiência"},
    {"estilo": "Rock Clássico", "funcao": "Base crunch com médios presentes"},
    {"estilo": "Rock / Hard Rock", "funcao": "Solo cortante com sustain e delay curto"},
    {"estilo": "Pop / Funk", "funcao": "Clean comprimido e cristalino para levadas rítmicas"},
    {"estilo": "Blues / Fusion", "funcao": "Drive dinâmico sensível ao toque da palheta"}
]

def carregar_timbres():
    if os.path.exists(ARQUIVO_JSON):
        with open(ARQUIVO_JSON, "r", encoding="utf-8") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def salvar_timbres(lista_timbres):
    with open(ARQUIVO_JSON, "w", encoding="utf-8") as f:
        json.dump(lista_timbres, f, indent=2, ensure_ascii=False)

def gerar_novo_timbre(pedaleira, cenario, nomes_existentes):
    regras_hw = PEDALEIRAS[pedaleira]

    prompt = f"""
    Atue como um engenheiro de áudio especialista em pedaleiras de guitarra.
    Crie um patch profissional, inédito e musical para a pedaleira: {pedaleira}.
    
    Objetivo do timbre:
    - Estilo musical: {cenario['estilo']}
    - Aplicação/Função: {cenario['funcao']}
    
    Regras obrigatórias de hardware:
    {regras_hw}
    
    Não repita nenhum destes nomes já existentes: {', '.join(nomes_existentes[-20:])}
    
    Instruções de engenharia de som:
    1. Organize a cadeia de sinal respeitando rigorosamente a ordem física da pedaleira.
    2. Use valores realistas nos knobs (de 0 a 100) que funcionem na prática sem embolar ou gerar microfonia.
    3. Explique claramente o porquê de cada efeito estar na cadeia e qual papel ele cumpre nesse estilo.
    
    Retorne APENAS um objeto JSON válido com esta estrutura exata:
    {{
      "id": "{int(datetime.now().timestamp())}",
      "nome": "Nome criativo do patch",
      "pedaleira": "{pedaleira}",
      "estilo": "{cenario['estilo']}",
      "funcao": "{cenario['funcao']}",
      "data_criacao": "{datetime.now().strftime('%Y-%m-%d')}",
      "explicacao_cadeia": "Explicação didática da ordem dos efeitos e do resultado sonoro",
      "blocos": [
        {{
          "efeito": "Nome do bloco/efeito",
          "papel": "O que esse efeito faz neste timbre",
          "parametros": {{"Knob1": 50, "Knob2": 70}}
        }}
      ]
    }}
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.75
        )
    )

    return json.loads(response.text)

if __name__ == "__main__":
    timbres = carregar_timbres()
    nomes_existentes = [t.get("nome", "") for t in timbres]

    # Gera 1 timbre para cada uma das 3 pedaleiras por execução
    for pedaleira in PEDALEIRAS.keys():
        cenario = random.choice(CENARIOS)
        print(f"Gerando timbre para {pedaleira} ({cenario['estilo']})...")
        novo_patch = gerar_novo_timbre(pedaleira, cenario, nomes_existentes)
        timbres.insert(0, novo_patch)
        nomes_existentes.append(novo_patch["nome"])

    salvar_timbres(timbres)
    print(f"Sucesso! Total de timbres salvos em {ARQUIVO_JSON}: {len(timbres)}")
