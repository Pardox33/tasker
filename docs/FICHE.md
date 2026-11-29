# Fiche : projet de fin de module DevOps (Tasker)

**Étudiante :** Nadia Limam **Dépôt :** _https://github.com/Pardox33/tasker_

## 1. Architecture

```
navigateur ► frontend (nginx :8081, seul port publié) ► backend (Spring Boot :8080) ► db (PostgreSQL, volume pgdata)
```

- 3 conteneurs assemblés par `docker-compose.yml` ; connexion entre services **par leur nom** (`db`, `backend`).
- Le port de la base et celui de l'API ne sont **pas publiés** ; la base a un volume persistant et un healthcheck ;
  chaque service attend la bonne santé du précédent (`depends_on: service_healthy`).
- Images : utilisateur non root, `HEALTHCHECK`, tags explicites (`postgres:17-alpine`, `eclipse-temurin:17-jre-alpine`, `node:22-alpine`).
- Chaîne : merge request ► `ci.yml` (contrôle + tests backend Java 17/21 + tests front Node 22/24 + build des images) ►
  tag `vX.Y.Z` ► `release.yml` (tests, publication des images sur GHCR **une seule fois**, mise en service + contrôle de santé).

## 2. Version mise en service

|                    |                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------- |
| Version en service | `v1.0.0`                                                                              |
| Images             | `ghcr.io/pardox33/tasker-backend:v1.0.0` et `ghcr.io/pardox33/tasker-frontend:v1.0.0` |
| Version précédente | `v1.1.0`                                                                              |
| Contrôle           | `curl http://localhost:8081/health` renvoie `{"status":"UP","version":"v1.0.0"}`      |

## 3. Déroulé du retour arrière

1. Constat : la version `v1.1.0` est en service (`curl .../health` montre `v1.1.0`).
2. `./scripts/rollback.sh` : lit la version précédente enregistrée avant le rollback (`v1.0.0`).
3. Le script télécharge les images `v1.0.0` **déjà publiées** (`docker compose pull`), relance les conteneurs avec `up -d --no-build`.
   Rien n'est reconstruit ; le volume `pgdata` est conservé, les données restent.
4. Contrôle automatique : `check.sh --health ... --expect-version v1.0.0` attend `status UP` et la version `v1.0.0`.
5. Vérification : `curl .../health` renvoie `v1.0.0` ; je me reconnecte et je retrouve mes tableaux.

## 4. Adresses des exécutions du pipeline

| Exécution                                    | Adresse                                                     |
| -------------------------------------------- | ----------------------------------------------------------- |
| Pipeline réussi (merge request verte)        | https://github.com/Pardox33/tasker/actions/runs/46300268495 |
| Pipeline en échec (merge request rouge)      | https://github.com/Pardox33/tasker/actions/runs/46314551425 |
| Publication et mise en service d'une version | https://github.com/Pardox33/tasker/actions/runs/46314672901 |
