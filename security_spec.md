# DESTINA — Spécification de sécurité (Phase 0 TDD)

## Invariants de données critiques

1. **Isolation absolue des données personnelles (PII)** : un document `/users/{userId}` (prénom, e-mail, date de naissance, pays, confession) ne peut jamais être lu ni listé par un autre utilisateur.
2. **Une seule rencontre active** : un utilisateur ne peut créer ou accepter une rencontre que si `users/{uid}.activeEncounterId` est vide (`""`).
3. **Confidentialité de la conversation** : seuls `participantA` et `participantB` (ou un administrateur vérifié) peuvent lire une rencontre ou ses messages.
4. **Révélation exclusivement mutuelle** : un document `/revealed_encounters/{encounterId}` ne peut être créé que si `decisionA == 'accept'` et `decisionB == 'accept'` sur la rencontre parente.
5. **Décisions de révélation indépendantes** : `participantA` ne peut modifier que `decisionA`, et `participantB` ne peut modifier que `decisionB`.
6. **Réaction de prière unique** : l'identifiant du document `/prayer_reactions/{requestId}_{userId}` interdit de prier deux fois pour la même demande.
7. **Exclusion bilatérale permanente** : après clôture sans révélation mutuelle, un enregistrement `/encounter_exclusions/{minUid}_{maxUid}` est créé et ne peut pas être supprimé par un utilisateur ordinaire.
8. **Protection administrateur** : le rôle administrateur repose exclusivement sur `request.auth.token.email_verified == true && request.auth.token.email == '066509602f@gmail.com'` ou l'existence d'un document dans `/admins/{uid}`.

## Les 12 charges utiles malveillantes (« Dirty Dozen »)

1. Lecture du profil `/users/victimeUid` par `attaquantUid` → **PERMISSION_DENIED**.
2. Liste complète de `/users` par un utilisateur non-admin → **PERMISSION_DENIED**.
3. Injection de champ fantôme `isAdmin: true` lors de la création de `/users/{uid}` → **PERMISSION_DENIED**.
4. Modification de `decisionB` par `participantA` dans `/encounters/{id}` → **PERMISSION_DENIED**.
5. Création de `/revealed_encounters/{id}` quand un seul participant a accepté → **PERMISSION_DENIED**.
6. Création d'un message dans `/encounters/{id}/messages` par un tiers hors conversation → **PERMISSION_DENIED**.
7. Usurpation de `senderId` dans `/bottles/{id}` ou `/encounters/{id}/messages/{mid}` → **PERMISSION_DENIED**.
8. Injection d'un identifiant de document de plus de 128 caractères ou avec caractères invalides → **PERMISSION_DENIED**.
9. Modification d'une rencontre déjà passée à l'état terminal `closed` ou `expired` → **PERMISSION_DENIED**.
10. Double création de `/prayer_reactions/{reqId}_{uid}` ou usurpation de `userId` → **PERMISSION_DENIED**.
11. Suppression d'une publication `/community_posts/{id}` appartenant à un autre utilisateur → **PERMISSION_DENIED**.
12. Lecture ou suppression de `/reports/{id}` par un utilisateur non-admin → **PERMISSION_DENIED**.
