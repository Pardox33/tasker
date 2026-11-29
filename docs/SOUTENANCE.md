# Déroulé de la soutenance (10 minutes)

## Avant la soutenance (à préparer)

- Une merge request **verte** déjà passée (adresse notée dans `docs/FICHE.md`).
- Une merge request **rouge** déjà passée (voir « Fabriquer l'échec » ci-dessous).
- Deux versions publiées : `v1.0.0` et `v1.1.0` (la deuxième contient un petit changement visible, par exemple le titre de la page d'accueil).
- Docker démarré dans WSL, `.env` avec `REGISTRY=ghcr.io/<utilisateur en minuscules>`, `docker login ghcr.io` fait.
- État de départ : `./scripts/deploy.sh v1.0.0` déjà lancé, puis `./scripts/deploy.sh v1.1.0` pour que `.deploy/previous` contienne `v1.0.0`.

## Déroulé

| Minutes | Ce que je montre | Ce que je dis |
|---|---|---|
| 0 - 1 | `README.md` et l'architecture | Trois conteneurs, un seul port publié, démarrage en une commande. |
| 1 - 3 | Merge request **verte** : onglet Checks, jobs `check`, `test-backend (17/21)`, `test-frontend (22/24)`, `build-images`, artefacts de rapports | Les tests passent d'abord, l'image n'est construite que si tout est vert (`needs`). La matrice teste deux versions. |
| 3 - 5 | Merge request **rouge** : le job en échec, ouvrir l'étape `Run the tests`, montrer la **première erreur utile** | Je cherche la première ligne `[ERROR]` (Maven) ou `FAIL` (Vitest), pas la fin du journal. Le job `build-images` n'est pas lancé. Si la protection de `main` est active : le bouton Merge est bloqué. |
| 5 - 8 | Tag `v1.1.0` : workflow `Release` (tests, publication, `deploy-test`), puis dans WSL `curl http://localhost:8081/health` | L'image est construite une seule fois ; la mise en service la télécharge, elle ne la reconstruit pas ; le contrôle de santé attend la bonne version. |
| 8 - 10 | `./scripts/rollback.sh` puis `curl .../health` : la version repasse à `v1.0.0` ; je me reconnecte : les données sont là | Retour arrière = redéployer une image déjà publiée, volume conservé. |

## Fabriquer l'échec

```bash
git switch -c demo/pipeline-rouge
# dans backend/src/test/java/com/nadia/tasker/ApiIntegrationTests.java :
#   méthode protectedRouteWithoutTokenIsRefused : remplacer isUnauthorized() par isOk()
git commit -am "test: demonstration d'un pipeline rouge"
git push -u origin demo/pipeline-rouge      # puis ouvrir la merge request vers main
```

La première erreur utile dans le journal de `test-backend` ressemble à :
`[ERROR] ApiIntegrationTests.protectedRouteWithoutTokenIsRefused:... Status expected:<200> but was:<401>`.

## Questions probables

- **Pourquoi le port de la base n'est pas publié ?** Seul le backend en a besoin, et il est sur le même réseau Docker ; publier le port exposerait la base.
- **Pourquoi `service_healthy` et pas seulement `depends_on` ?** `depends_on` seul attend le démarrage du conteneur, pas que PostgreSQL accepte les connexions.
- **Pourquoi l'image n'est jamais reconstruite au déploiement ?** Ce qui a été testé et publié est exactement ce qui tourne ; reconstruire pourrait donner un résultat différent.
- **Que fait la matrice ?** Elle exécute les tests sur Java 17 et 21, Node 22 et 24 : elle montre la compatibilité avec la version suivante.
- **Que se passe-t-il pour les données au retour arrière ?** Elles sont dans le volume `pgdata`, qui n'est pas touché. Attention : un changement de schéma incompatible demanderait un plan de migration.
