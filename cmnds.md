cd cli
conda create -n sharp python=3.13
conda activate sharp
pip install -r requirements.txt
sharp --help

---

docker compose -f docker-compose.mac.yml up --build
