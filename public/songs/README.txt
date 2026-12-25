Custom Looping Christmas Song Playlist
=====================================

To play your own MP3 files automatically:
1. Drop song1.mp3, song2.mp3, song3.mp3 (or any MP3 filenames) into this folder (/public/songs/).
2. Update playlist.json like this:
{
  "tracks": [
    { "title": "My Winter Song 1", "src": "./songs/song1.mp3" },
    { "title": "My Winter Song 2", "src": "./songs/song2.mp3" },
    { "title": "My Winter Song 3", "src": "./songs/song3.mp3" }
  ]
}

You can also click "+ MP3" inside the in-game music player to load local songs directly from your device with zero setup.
Until custom tracks are added, Winterhaven seamlessly plays its built-in procedural Web Audio ambient Christmas playlist.
