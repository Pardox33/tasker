# Tasker : application Kanban et chaîne DevOps

Application web de gestion de tâches (tableaux, colonnes, tâches avec priorité, étiquettes, sous-tâches, commentaires, tableau de bord)
construite autour d'une **chaîne DevOps complète** : Git, script de contrôle, Docker, Docker Compose, intégration continue, publication,
mise en service et retour arrière.

| Partie | Technologie | Dossier |
|---|---|---|
| Interface | React 19 + Vite, servie par nginx | `frontend/` |
| API REST | Spring Boot 3.5 (Java 17), JWT, Spring Data JPA | `backend/` |
| Base de données | PostgreSQL 17 (H2 en développement local) | service `db` de `docker-compose.yml` |

```
 navigateur ──► frontend (nginx, port 8081, seul port publié)
                   │  /api/*  et  /health
                   ▼
               backend (Spring Boot, port 8080, non publié)
                   │  jdbc:postgresql://db:5432
                   ▼
               db (PostgreSQL, non publié, volume pgdata)
```

## Démarrer en une commande

Prérequis : Docker avec Docker Compose v2 (WSL2 / Ubuntu convient).

```bash
./scripts/start.sh
```

Le script crée le fichier `.env` avec des secrets aléatoires (la première fois), construit les images, démarre les trois conteneurs
et attend que l'application soit en bonne santé. Puis ouvre **http://localhost:8081**.

Contrôler la santé et la version en service :

```bash
curl http://localhost:8081/health        # {"status":"UP","version":"dev"}
docker compose ps                        # les trois services doivent être "healthy"
docker compose down                      # arrêter (les données restent dans le volume)
```

## En cas de problème

| Symptôme | Cause probable et solution |
|---|---|
| Connexion refusée avec `403` dans les journaux de nginx | La requête est prise pour une requête d'un autre site (CORS). Vérifier `proxy_set_header Host $http_host;` dans `frontend/nginx.conf`, puis `docker compose up --build -d`. |
| `service "backend" is unhealthy` | `docker compose logs backend` : base inaccessible ou erreur de démarrage |
| `required variable POSTGRES_PASSWORD is missing` | Le fichier `.env` n'existe pas : lancer `./scripts/start.sh` |
| Anciennes données ou mauvais mot de passe de base après un changement de `.env` | `docker compose down -v` (supprime le volume), puis `./scripts/start.sh` |

## Sans Docker (développement)

```bash
cd backend  && mvn spring-boot:run       # API sur http://localhost:8080 (base H2 dans ./data)
cd frontend && npm install && npm run dev   # interface sur http://localhost:5173
```

## Tests

| Partie | Commande | Contenu |
|---|---|---|
| Backend | `cd backend && mvn test` | tests d'intégration JUnit : `/health`, accès refusé sans token, mauvais mot de passe, e-mail déjà utilisé, tableau créé, titre vide refusé, isolation entre utilisateurs |
| Frontend | `cd frontend && npm test` | 11 tests : connexion, routes protégées, tableau, tâche, commentaire, tableau de bord, glisser-déposer |

## Script de contrôle

```bash
./scripts/check.sh                                       # contrôles statiques du dépôt
./scripts/check.sh --health http://localhost:8081        # + santé de l'application qui tourne
./scripts/check.sh --health http://localhost:8081 --expect-version v1.0.0
```

Code de sortie : `0` tout est correct, `1` au moins un contrôle échoue, `2` mauvaise utilisation.
Il vérifie : fichiers requis, `.env` ignoré par Git, aucun token ni clé privée suivis, Dockerfiles (utilisateur non root, `HEALTHCHECK`,
tags explicites), règles Compose (port de la base non publié, volume nommé, `service_healthy`, connexion par le nom du service).
La CI l'exécute en premier.

## Workflow Git

- La branche `main` contient toujours une version qui fonctionne. On n'y pousse pas directement.
- Chaque travail se fait sur une branche : `feature/nom`, `fix/nom`, `docs/nom`, `ci/nom`.
- On ouvre une **merge request** (pull request GitHub) vers `main` : le pipeline s'exécute, on fusionne seulement s'il est vert.
- Messages de commit courts, à l'impératif, avec un préfixe : `feat: ...`, `fix: ...`, `test: ...`, `ci: ...`, `docs: ...`, `chore: ...`.
- Aucun secret dans le dépôt : `.env` est ignoré, seul `.env.example` (valeurs factices) est suivi.

## Intégration continue (`.github/workflows/ci.yml`)

Déclenchée à chaque merge request vers `main`.

| Job | Rôle | Rapport en artefact |
|---|---|---|
| `check` | script de contrôle | |
| `test-backend (17)` et `(21)` | `mvn test` sur Java 17 et 21 (matrice) | `test-report-backend-java17/21` (rapports JUnit) |
| `test-frontend (22)` et `(24)` | lint, tests, build sur Node 22 et 24 (matrice) | `test-report-frontend-node22/24` (`junit.xml`) |
| `build-images` | construit les deux images, **seulement si** tout ce qui précède est vert (`needs`) | |

Matrice de versions : le backend est écrit pour Java 17 ; l'exécuter aussi sur Java 21 vérifie qu'il reste compatible avec la version
suivante. Même idée pour le front sur deux versions de Node. Si une seule version échoue, le nom du job (`test-backend (21)`) indique
laquelle, et le problème vient d'une incompatibilité avec cette version.

## Livraison et mise en service

```bash
git tag -a v1.0.0 -m "Version 1.0.0"
git push origin v1.0.0
```

Le workflow `release.yml` se déclenche sur le tag :

1. `tests` : mêmes tests que pour une merge request.
2. `publish` : construit les images **une seule fois** et les publie sur GHCR :
   `ghcr.io/<utilisateur>/tasker-backend:v1.0.0` et `tasker-frontend:v1.0.0`. Le numéro de version est inscrit dans l'image
   (`GET /health` le renvoie).
3. `deploy-test` : met cette version en service dans l'environnement GitHub `test` avec `scripts/deploy.sh`, qui **télécharge** les
   images (`docker compose pull`, `up --no-build` : rien n'est reconstruit) puis contrôle `GET /health` et la version attendue.

Mise en service à la main (par exemple dans WSL) : mettre `REGISTRY=ghcr.io/<utilisateur en minuscules>` dans `.env`, puis

```bash
./scripts/deploy.sh v1.0.0
```

## Retour arrière

```bash
./scripts/rollback.sh            # redéploie la version précédente (mémorisée dans .deploy/previous)
./scripts/rollback.sh v1.0.0     # ou une version choisie
curl http://localhost:8081/health
```

Le retour arrière redéploie une image **déjà publiée** : aucune reconstruction, le volume `pgdata` est conservé, donc les données aussi.
Il est aussi possible depuis GitHub : Actions > Deploy > Run workflow > version `v1.0.0`.

## Bonus

| Bonus | Où |
|---|---|
| Protection de `main` | `./scripts/protect-main.sh OWNER/REPO` (ou Settings > Branches) : les jobs du pipeline doivent être verts pour fusionner |
| Déploiement automatique sur tag | `release.yml` (job `deploy-test`) |
| Matrice de versions | `ci.yml` (Java 17 / 21, Node 22 / 24) |

## Structure du dépôt

```
.github/workflows/   ci.yml  release.yml  deploy.yml
backend/             API Spring Boot (+ Dockerfile, tests, README de l'API)
frontend/            interface React (+ Dockerfile, nginx.conf, tests)
scripts/             check.sh  start.sh  deploy.sh  rollback.sh  protect-main.sh
docs/                FICHE.md (fiche d'une page)  SOUTENANCE.md (déroulé de la démonstration)
docker-compose.yml   db + backend + frontend
.env.example         modèle de configuration (le vrai .env n'est jamais suivi)
```
