/* 하람이의 성경 속으로 · 조회수, 좋아요, 댓글 (site.py가 사이트 폴더마다 복사한다).
   <script src=".../social.js" data-api="https://..." data-store="haram" defer></script>
   화 페이지: <div id="social" data-id="numbers/001">   목차: <a data-sid="numbers/001">   홈: <p id="total"> */
(function () {
  var me = document.currentScript, API = me && me.getAttribute("data-api"), ST = (me && me.getAttribute("data-store")) || "haram";
  if (!API) return;
  function get(p) { return fetch(API + p).then(function (r) { return r.json(); }); }
  function post(p, d) {
    return fetch(API + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "잠시 뒤에 다시 해 주세요."); return j; }); });
  }
  function n(x) { return (x || 0).toLocaleString("ko-KR"); }
  function h(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function cid() {
    var c = ls(ST + "-cid");
    if (!c) { c = ""; for (var i = 0; i < 24; i++) c += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]; ls(ST + "-cid", c); }
    return c;
  }

  var box = document.getElementById("social");
  if (box) {
    var id = box.getAttribute("data-id"), liked = ls(ST + "-liked-" + id) === "1";
    box.innerHTML =
      '<div class="sn"><button class="like' + (liked ? " on" : "") + '" type="button">♥ <b>-</b></button><span class="views">조회 <b>-</b></span></div>' +
      '<section class="cmts"><h3>댓글</h3><form autocomplete="off"><input name="name" maxlength="12" placeholder="별명" required>' +
      '<textarea name="body" maxlength="300" rows="3" placeholder="이 화를 읽고 든 생각을 남겨 주세요." required></textarea>' +
      '<input name="website" class="hp" tabindex="-1" aria-hidden="true"><button type="submit">남기기</button>' +
      '<p class="hint">별명만 쓰고, 이름·학교·전화번호 같은 개인정보는 쓰지 마세요. 댓글은 확인한 뒤에 보여요.</p></form><ol></ol></section>';
    var likeB = box.querySelector(".like"), viewB = box.querySelector(".views b");
    function show(c) { if (c.l !== undefined) likeB.querySelector("b").textContent = n(c.l); if (c.v !== undefined) viewB.textContent = n(c.v); }
    var today = new Date().toISOString().slice(0, 10);
    if (ls(ST + "-seen-" + id) !== today) {
      post("/view", { id: id }).then(function (c) { ls(ST + "-seen-" + id, today); show(c); }).catch(function () {});
    } else {
      get("/stats?ids=" + encodeURIComponent(id)).then(function (d) { show(d[id] || { v: 0, l: 0 }); }).catch(function () {});
    }
    likeB.onclick = function () {
      if (liked) return;
      liked = true; likeB.classList.add("on");
      post("/like", { id: id, cid: cid() }).then(function (c) { ls(ST + "-liked-" + id, "1"); show(c); })
        .catch(function () { liked = false; likeB.classList.remove("on"); });
    };
    var list = box.querySelector("ol"), form = box.querySelector("form"), F = form.elements, hint = box.querySelector(".hint"), base = hint.textContent;
    get("/comments?id=" + encodeURIComponent(id)).then(function (cs) {
      list.innerHTML = cs.map(function (c) {
        return '<li><b>' + h(c.name) + '</b> <span>' + new Date(c.at).toLocaleDateString("ko-KR") + '</span><p>' + h(c.body) + '</p></li>';
      }).join("");
    }).catch(function () {});
    form.onsubmit = function (e) {
      e.preventDefault();
      var b = form.querySelector("button"); b.disabled = true;
      post("/comments", { id: id, name: F.name.value, body: F.body.value, website: F.website.value })
        .then(function () { F.body.value = ""; hint.textContent = "고마워요! 확인한 뒤에 보여요."; })
        .catch(function (er) { hint.textContent = er.message; })
        .then(function () { b.disabled = false; setTimeout(function () { hint.textContent = base; }, 6000); });
    };
  }

  var links = document.querySelectorAll("a[data-sid]");
  if (links.length) {
    var ids = [].map.call(links, function (a) { return a.getAttribute("data-sid"); });
    for (var i = 0; i < ids.length; i += 300) (function (part) {
      get("/stats?ids=" + encodeURIComponent(part.join(","))).then(function (d) {
        [].forEach.call(links, function (a) {
          var c = d[a.getAttribute("data-sid")], t = a.querySelector(".n");
          if (c && t) t.insertAdjacentHTML("beforeend", ' <span class="sc">조회 ' + n(c.v) + (c.l ? " · ♥ " + n(c.l) : "") + (c.c ? " · 댓글 " + n(c.c) : "") + "</span>");
        });
      }).catch(function () {});
    })(ids.slice(i, i + 300));
  }

  var tot = document.getElementById("total");
  if (tot) get("/total").then(function (t) {
    if (t.v) tot.textContent = "지금까지 조회 " + n(t.v) + " · ♥ " + n(t.l) + " · 댓글 " + n(t.c);
  }).catch(function () {});
})();
