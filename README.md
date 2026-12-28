# RamiTiles

Puzzles inspirés de Rummikub®. Projet indépendant, non affilié ni approuvé par le détenteur de la marque.
Licence MIT.

## Sur Android (Termux, installé depuis F-Droid)
    pkg install nodejs unzip
    termux-setup-storage
    cp ~/storage/downloads/ramitiles.zip ~ && cd ~ && unzip ramitiles.zip
    cd ramitiles && npm install && npm start
Puis ouvrir http://localhost:8080 dans le navigateur.

## Depuis un ordinateur (iPhone ou Android sur le même Wi-Fi)
    npm install && npm start
Ouvrir sur le téléphone http://ADRESSE-IP-DE-L-ORDINATEUR:8080

`npm test` vérifie 300 puzzles. `npm run build` crée la version statique dans `dist/`.

## Règles
Suite : au moins 3 nombres consécutifs d'une couleur. Série : 3 ou 4 fois le même nombre, couleurs différentes.
Toutes les tuiles du chevalet (jaunes) doivent finir sur la table. Pas de jokers.
