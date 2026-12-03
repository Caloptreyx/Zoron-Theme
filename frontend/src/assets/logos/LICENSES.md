# Product logos on server tiles

The marks `tileLogos` shows on the tiles of runtime, database, web server and bot eggs (`gameLogo()` in
`lib/tiles.ts`, imported in `elements/tiles/TileFace.tsx`). Each is the product's own full colour mark, unaltered,
taken from Gil Barbara's SVG Logos at commit `d6960edc1b7309d392c76e40d3a320df7f9ff85c`
(https://github.com/gilbarbara/logos), released under CC0 1.0 Universal
(https://creativecommons.org/publicdomain/zero/1.0/). Fetched with the taste skill's `icons.mjs` (cropped to the
drawing), then optimised with svgo 3.3.5 (`preset-default`, one decimal place, the width, height and `data-`
attributes removed).

CC0 covers the drawings only. Every mark remains the trademark of its owner and is used nominatively, to say which
product a server runs; no endorsement is implied.

| file           | set id                | product            | owner's site                  |
| -------------- | --------------------- | ------------------ | ----------------------------- |
| apache.svg     | logos:apache-http     | Apache HTTP Server | https://httpd.apache.org/     |
| bun.svg        | logos:bun             | Bun                | https://bun.sh/               |
| deno.svg       | logos:deno            | Deno               | https://deno.land/            |
| discord.svg    | logos:discord-icon    | Discord            | https://discord.com/          |
| dotnet.svg     | logos:dotnet          | .NET               | https://dotnet.microsoft.com/ |
| go.svg         | logos:go              | Go                 | https://go.dev/               |
| influxdb.svg   | logos:influxdata-icon | InfluxDB           | https://www.influxdata.com/   |
| java.svg       | logos:java            | Java               | https://www.java.com/         |
| lua.svg        | logos:lua             | Lua                | https://www.lua.org/          |
| mariadb.svg    | logos:mariadb-icon    | MariaDB            | https://mariadb.org/          |
| mongodb.svg    | logos:mongodb-icon    | MongoDB            | https://www.mongodb.com/      |
| mysql.svg      | logos:mysql-icon      | MySQL              | https://www.mysql.com/        |
| nginx.svg      | logos:nginx           | NGINX              | https://nginx.org/            |
| nodejs.svg     | logos:nodejs-icon     | Node.js            | https://nodejs.org/           |
| php.svg        | logos:php             | PHP                | https://www.php.net/          |
| postgresql.svg | logos:postgresql      | PostgreSQL         | https://www.postgresql.org/   |
| python.svg     | logos:python          | Python             | https://www.python.org/       |
| redis.svg      | logos:redis           | Redis              | https://redis.io/             |
| wordpress.svg  | logos:wordpress-icon  | WordPress          | https://wordpress.org/        |
