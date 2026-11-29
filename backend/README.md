# tasker-api — Backend Spring Boot du projet Kanban « tasker »

API REST (Spring Boot 3.5, Java 17+, Spring Data JPA, Spring Security + JWT) qui remplace le `localStorage` du front React.
Package de base : `com.nadia.tasker`. Port : `8080`.

## 1. Lancer le projet

1. IntelliJ : **File > Open** et choisis le fichier `pom.xml` (Open as Project). Attends la fin du téléchargement Maven.
2. Lance la classe `TaskerApplication` (bouton ▶), ou dans un terminal : `mvn spring-boot:run`.
3. Le serveur écoute sur `http://localhost:8080`. Le front React (Vite, port 5173) est déjà autorisé (CORS).

**Base de données** : par défaut H2 en fichier (dossier `data/`), rien à installer, les données restent après un redémarrage.
Pour MySQL, commente les 4 lignes H2 de `application.properties` et décommente le bloc MySQL.
Le serveur MySQL doit être démarré, sinon Hibernate affiche l'erreur « Unable to determine Dialect without JDBC metadata ».

**Secret JWT** : change `app.jwt.secret` (32 caractères minimum) avant tout vrai déploiement.

## 2. Structure

| Dossier | Rôle |
|---|---|
| `entity/` | Tables : User, Board, BoardColumn, Task, Label, Subtask, Comment |
| `repository/` | Accès base de données (Spring Data JPA) |
| `dto/` | Objets JSON reçus et envoyés, avec les règles de validation |
| `service/` | Logique métier (une classe par domaine) + `Mapper` entité → JSON |
| `controller/` | Routes REST |
| `security/` + `config/` | JWT, filtre d'authentification, CORS, BCrypt |
| `exception/` | Erreurs JSON uniformes |

Chaque utilisateur ne voit **que ses données** : un tableau, une colonne, une tâche ou un commentaire qui appartient à
quelqu'un d'autre répond `404`, comme s'il n'existait pas.

## 3. Routes

Toutes les routes, sauf `/api/auth/**`, demandent l'en-tête `Authorization: Bearer <token>`.

| Méthode | Route | Rôle (besoin du cahier) |
|---|---|---|
| POST | `/api/auth/register` | Créer un compte (2.1.1) → renvoie `{ token, user }` |
| POST | `/api/auth/login` | Se connecter (2.1.2) → renvoie `{ token, user }` |
| GET | `/api/users/me` | Lire mon profil |
| PUT | `/api/users/me` | Modifier nom / e-mail (2.1.4) |
| PUT | `/api/users/me/password` | Changer le mot de passe (2.1.4), `204` |
| GET | `/api/boards` | Liste des tableaux (nom, nb colonnes, nb tâches) (2.2.2) |
| POST | `/api/boards` | Créer un tableau |
| GET | `/api/boards/{id}` | Tableau complet : colonnes, tâches, étiquettes, sous-tâches, commentaires |
| PUT | `/api/boards/{id}` | Renommer le tableau |
| DELETE | `/api/boards/{id}` | Supprimer le tableau |
| DELETE | `/api/boards/{id}/columns` | Vider le tableau (supprime colonnes et tâches) |
| POST | `/api/boards/{id}/columns` | Ajouter une colonne |
| PUT | `/api/boards/{id}/columns/order` | Réorganiser les colonnes `{ "columnIds": [3,1,2] }` |
| PUT | `/api/columns/{id}` | Renommer une colonne |
| DELETE | `/api/columns/{id}` | Supprimer une colonne et ses tâches |
| POST | `/api/columns/{columnId}/tasks` | Créer une tâche |
| PUT | `/api/tasks/{id}` | Modifier une tâche |
| PUT | `/api/tasks/{id}/move` | Déplacer (glisser-déposer) `{ "columnId": 2, "position": 0 }` |
| DELETE | `/api/tasks/{id}` | Supprimer une tâche |
| POST | `/api/tasks/{id}/comments` | Ajouter un commentaire (2.3.7) |
| DELETE | `/api/comments/{id}` | Supprimer un commentaire |
| GET / POST | `/api/labels` | Lister / créer les étiquettes (2.3.5) |
| DELETE | `/api/labels/{id}` | Supprimer une étiquette (retirée de toutes les tâches) |
| GET | `/api/dashboard?boardId=` | Statistiques, graphiques, échéances (2.4.1 à 2.4.3). Sans `boardId` : tous les tableaux |

### Corps d'une tâche (création et modification)

```json
{
  "title": "Réviser le chapitre SOA",
  "description": "Chapitres 1 à 3",
  "priority": "High",
  "deadline": "2026-12-01",
  "labelIds": [1, 2],
  "subtasks": [ { "text": "Lire le cours", "done": true } ]
}
```

- `priority` : `Critical`, `High`, `Medium` ou `Low` (même orthographe que le front). Vide = `Low`.
- `deadline` : `aaaa-mm-jj` ou `null` (pas la chaîne vide).
- À la modification, les **étiquettes et les sous-tâches sont remplacées** par les listes envoyées.
- Les commentaires ont leurs propres routes : l'auteur est le nom du compte connecté et la date est mise par le serveur.

### Réponses d'erreur

```json
{ "status": 400, "message": "Validation failed", "errors": { "title": "must not be blank" } }
```

| Code | Quand |
|---|---|
| 400 | Données invalides, mauvais mot de passe actuel |
| 401 | Pas de token, token expiré, identifiants incorrects |
| 404 | Élément inexistant ou appartenant à un autre utilisateur |
| 409 | E-mail déjà utilisé |

## 4. Tester

Ouvre `tasker-api.http` dans IntelliJ et lance les requêtes dans l'ordre (le token et les id sont gardés automatiquement).
Avec Postman, importe les mêmes requêtes à la main. Le test `TaskerApplicationTests` vérifie que l'application démarre (base H2 en mémoire).

## 5. Brancher le front React

1. À la connexion ou à l'inscription, garde `token` (par exemple dans `localStorage["token"]`).
2. Envoie-le dans chaque requête : `Authorization: Bearer <token>`. Un `401` signifie : retour à `/signin`.
3. Les id sont maintenant des **nombres** donnés par le serveur (plus de `crypto.randomUUID()`).
4. Correspondance avec ton code :

| Dans le front | Route à appeler |
|---|---|
| `Boards.jsx` : createBoard / saveRename / deleteBoard | POST / PUT / DELETE `/api/boards` |
| `Board.jsx` : ouverture du tableau | GET `/api/boards/{id}` |
| `Board.jsx` : addColumn / deleteColumn / clearBoard | POST `/boards/{id}/columns` / DELETE `/columns/{id}` / DELETE `/boards/{id}/columns` |
| `Column.jsx` : updateColumnTitle | PUT `/api/columns/{id}` |
| `useDragDropDnd.js` (colonne déplacée) | PUT `/boards/{id}/columns/order` |
| `useDragDropDnd.js` (tâche déplacée) | PUT `/api/tasks/{id}/move` |
| `AddWindow.jsx` : handleSave | POST `/columns/{id}/tasks` ou PUT `/tasks/{id}` |
| `AddWindow.jsx` : addComment / removeComment | POST `/tasks/{id}/comments` / DELETE `/comments/{id}` |
| `AddWindow.jsx` : étiquettes | GET / POST / DELETE `/api/labels` |
| `Dashboard.jsx` | GET `/api/dashboard` |
| `Profile.jsx` | PUT `/api/users/me` et `/api/users/me/password` |

Tri, recherche et indicateur de retard restent côté front : ils ne changent pas.

## 6. Choix de conception et limites

- **JWT** valable 24 h (`app.jwt.expiration-ms`), sans refresh token. Stocker le token dans `localStorage` est simple mais exposé aux attaques XSS.
- **Mots de passe** : hachés avec BCrypt, jamais renvoyés.
- **Colonne « terminée »** pour le tableau de bord : nom `Done`, `Terminé`, `Finished` ou `Completed` (comme dans le front).
- Une tâche ne peut être déplacée que **dans son propre tableau**.
- La date « aujourd'hui » du tableau de bord est celle du serveur.
- Pas de rôles (tous les utilisateurs ont les mêmes droits sur leurs propres données).

## 7. Spring Boot 4.x

Ce projet utilise Spring Boot **3.5.6**. Si tu veux rester sur 4.1.x comme tes autres projets, le code Java ne change presque pas, mais le `pom.xml` oui
(les starters sont renommés : `spring-boot-starter-web` devient `spring-boot-starter-webmvc`, et les starters de test changent aussi).
Le plus simple est de générer un projet 4.1.x avec start.spring.io (Web, Data JPA, Security, Validation, H2, MySQL), d'ajouter les 3 dépendances `jjwt`
du `pom.xml` fourni, puis de copier le dossier `src/` de ce projet.
