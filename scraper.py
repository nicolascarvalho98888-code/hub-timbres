import json
import socket
import time
import urllib.request
from bs4 import BeautifulSoup

# Força o Python a usar IPv4 no Windows (evita erro de DNS/IPv6 no roteador)
old_getaddrinfo = socket.getaddrinfo
def new_getaddrinfo(*args, **kwargs):
    responses = old_getaddrinfo(*args, **kwargs)
    return [r for r in responses if r[0] == socket.AF_INET]
socket.getaddrinfo = new_getaddrinfo

ARQUIVO_JSON = "patches.json"

PEDALEIRAS = {
    "Zoom G1 Four": "G1FOUR",
    "Zoom G5n": "G5n",
    "Zoom MS-50G": "MS50G",
    "BOSS GT-1": "GT1",
    "BOSS GT-100": "GT100",
    "Line 6 POD Go": "PODGO"
}

def buscar_novos_timbres():
    try:
        with open(ARQUIVO_JSON, "r", encoding="utf-8") as f:
            patches_atuais = json.load(f)
    except FileNotFoundError:
        patches_atuais = []

    chaves_existentes = {
        (p["titulo"].lower(), p["pedaleira"].lower()) for p in patches_atuais
    }
    proximo_id = max([p["id"] for p in patches_atuais], default=0) + 1
    total_adicionados = 0

    for nome_pedaleira, codigo_url in PEDALEIRAS.items():
        url = f"https://guitarpatches.com/patches.php?unit={codigo_url}"
        print(f"Buscando timbres de {nome_pedaleira} ({url})...")

        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", errors="ignore")
            soup = BeautifulSoup(html, "html.parser")
        except Exception as erro:
            print(f"Erro ao acessar {nome_pedaleira}: {erro}")
            continue

        adicionados_nesta = 0

        for link in soup.find_all("a", href=True):
            href = link["href"]
            if "mode=show" in href and "ID=" in href:
                titulo_limpo = link.get_text(strip=True)
                chave = (titulo_limpo.lower(), nome_pedaleira.lower())

                if not titulo_limpo or chave in chaves_existentes:
                    continue

                url_completa = f"https://guitarpatches.com/{href.lstrip('/')}"

                novo_patch = {
                    "id": proximo_id,
                    "titulo": titulo_limpo,
                    "estilo": "Comunidade (GuitarPatches)",
                    "pedaleira": nome_pedaleira,
                    "guitarra": "Padrão / Variada",
                    "cadeia": [f"Preset Externo ({codigo_url})"],
                    "parametros": [
                        {
                            "efeito": "Arquivo Oficial",
                            "knobs": [
                                {"nome": "FONTE", "valor": "WEB"},
                                {"nome": "UNIDADE", "valor": codigo_url}
                            ]
                        }
                    ],
                    "notas": f"Importado automaticamente. Baixe o arquivo original em: {url_completa}"
                }

                patches_atuais.append(novo_patch)
                chaves_existentes.add(chave)
                proximo_id += 1
                adicionados_nesta += 1
                total_adicionados += 1

                if adicionados_nesta >= 3:
                    break

        time.sleep(1)

    if total_adicionados > 0:
        with open(ARQUIVO_JSON, "w", encoding="utf-8") as f:
            json.dump(patches_atuais, f, ensure_ascii=False, indent=2)
        print(f"Sucesso! {total_adicionados} novos timbres adicionados no total.")
    else:
        print("Nenhum timbre inédito encontrado hoje.")

if __name__ == "__main__":
    buscar_novos_timbres()
