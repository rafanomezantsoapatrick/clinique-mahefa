# Cabinet — Documentation technique

## Fusion des seeds avec les documents persistés (`loadClinicData`)

Au démarrage, le serveur charge les documents de `data/clinic-data.json` et les
fusionne avec les seeds codés en dur (`seedKnowledgeDocuments`) selon la règle
suivante :

1. **Les seeds sont toujours présents** dans la base, même si le fichier de
   persistance est absent ou incomplet.
2. **Si un seed a été modifié en base** (titre, texte), la version persistée
   l'emporte. Le flag `builtIn: true` et `ragEnabled` (par défaut `true`) sont
   forcés côté serveur.
3. **Les documents ajoutés par l'utilisateur** (`builtIn != true`) sont
   conservés tels quels.
4. **Si un seed est manquant** en base (ex: nouveau seed livré dans une mise à
   jour), il est ajouté à la liste et **persisté au prochain `saveClinicData`**.

⚠️ **Conséquence** : si tu modifies le texte d'un seed dans le code source, la
modification **ne sera pas prise en compte** tant que la version persistée
existe en base. Pour forcer la mise à jour, supprime le document correspondant
dans `data/clinic-data.json` (ou supprime le fichier entier pour repartir des
seeds).

⚠️ **Suppression de seed** : supprimer un seed du code source ne le supprime
**pas** de la base persistée (il sera conservé comme document utilisateur).
Pour le retirer, supprime-le manuellement dans `data/clinic-data.json`.