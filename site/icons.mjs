const paths = {
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
  events:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h.1M7 17h2m3 0h2',
  discover:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6Z',
  sell:'M4 12v9h16v-9M3 4h18l1 6a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 10zM9 21v-6h6v6',
  walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0ZM6 13l2-4 4-1 3 4 4 1M12 8l-2 7 5 2 1 5m-6-7-2 4-4 2',
  reference:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1zm0 0v14',
  reset:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-6 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2',
  pause:'M8 5v14m8-14v14', play:'M7 4l12 8-12 8z',
  arrow:'M4 12h16m-6-6 6 6-6 6',save:'M6 3h12v18l-6-4-6 4z',
  loom:'M12 2 2 12l10 10 10-10ZM12 7l-5 5 5 5 5-5Z',
  dates:'M12 22V8m0 2C10 4 5 5 2 10m10 0c1-6 7-5 10 0m-10 0Q8 2 5 3m7 7q3-8 7-7M8 12v3m8-3v3',
  coffee:'M3 9h14v4a7 7 0 0 1-14 0ZM17 10h2a3 3 0 1 1-2 6M7 3l1 3m4-3 1 3M2 21h17',
  music:'M9 18V6l11-3v12M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm11-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  wheel:'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v16M4 10h16M6 4l12 12M18 4 6 16m1 6 5-12 5 12',
  close:'M6 6l12 12M6 18 18 6', copy:'M8 8h13v13H8ZM4 16H3V3h13v1',
  sound:'M4 9h4l5-5v16l-5-5H4zM16 8q4 4 0 8M19 5q7 7 0 14',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2'
};
export function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
