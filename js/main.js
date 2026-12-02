$(function(){
  /*-------------------------------
  ハンバーガーメニュー
  ---------------------------------*/
  $(".hamburger").click(function () {
    $(this).toggleClass("active");
    $("#header .navi").toggleClass("active");
  });
  $(".navi a").click(function () {
    $(".hamburger").removeClass("active");
    $("#header .navi").removeClass("active");
  });

  /*-------------------------------
  fadein
  ---------------------------------*/
  $(".fadein").on("inview", function() {
    $(this).addClass("inview");
  })
  
});