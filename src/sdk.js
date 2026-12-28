// YouTube Playables SDK. YouTube dışında (yerel testte) null olur ve oyun SDK'sız çalışır.
export const YT = (window.ytgame && window.ytgame.IN_PLAYABLES_ENV) ? window.ytgame : null;
