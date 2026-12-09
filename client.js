/**
 * Browser half of `dsh-plugin-center`: the sidebar entry and the panel that
 * compares installed bundles with the internal hub, updates them in one click,
 * and publishes the current checkout's version back to the hub.
 *
 * All work happens on the Host behind `api/plugin-center`; this file only
 * renders state and forwards clicks. The visual language (canvas glow, glass
 * cards, pill buttons, uppercase table head) is shared with `dsh-session-cleaner`.
 */

window.__ModuleLoader__.load({
  id: 'dsh-plugin-center',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    /** Sidebar icon: the package icon, embedded so the sidebar needs no asset URL. */
    const APP_ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAABFAUlEQVR42r29a6xmV3km+Dxr7e/7zqWq7HJd8BUHjO3G3GJoAiQkYIaQRN1JE2acJk06TdOEtCajqGekoaVJJNuRZn6gaSnNPwiimQgyHayWWspI3SFpCBGZgcmFNISLMZiLbVwuV7mqzu277L3WOz/WWnu/a+21j510eo71+dQ557vutdZ7ed7nfV7iv/Dr/k+KBYCHf44u/e5tH5XbOMMr2w1eL/CvozHXG+/vpuUp33kByfJ52P8PIAhAIOpv0v8eACX+Lv4l3lEAiIT7kaKeeHh+keHZwOGxYLoP+1dm/uLhdwyPEwl/FEr+Gukr/j29D+nfoP778OlFBIRIY0lxfs+xecR7fxVivmAX+Lys8KVPvYePH3fd/yZf/Bs/8gExeBCSPuFbPia3kPiH8P4nIHitnZvT4YKHD+tbAOJBEGEN0gJRf0srGNeZahtA7RtRb5zDNc3WXPpF7TcPpV9RMlx00ReB6TUkW6Nsu3L43i8qh1+rd9u/D6rN2e+p6kZIb9HAzPo9BHGA27grMPxTQn7fif3dT7+bT8YPTTwI4iH6/382gAjvfxgm7bz7PtK+zTTNLwj825stcxIecBvAd04AeFKfLRAcTm3/23Ti4qIMV4lgYQnSyS03AEX6bUGoTRSfRyiFtZmwMhxfof5dML9ijBtc4g9hYaX/PQsrIv1JR2a11NuNG0P6/eIdhIAxjaWZATBAt/T7tObfw3Uf/4N3zz6VLMLD98MPpu+/wgZ44AExD8Wd9qaPrF9u7PwDtsFP0QBuDcD7LhxbmrCepf0UUOK54LBcHLb+sAHiZU9nKG2EzCz3+yGa5XQx1cnvF1AqpprJLRS/yyxCXAnmLoTpb5MHRdmB3mXkf9dWoN+UfvicEu9DAvAiHvAAhLSN2Q6WwXf+P7Rt9/7PvnfxV+Ua/a1ugDc9IM1nH2L3wx+Rkzsz/37v8X47M/Nu6T0gYkgjzI0h1TEZrDdzu1culhTHC8MCsHznlauvT7BAmfTyOYrXzXxBcT9hsbDMY4vR2sb7mHI/iH5SmXYJ6kn7zanCFQlfHiCbbWtc6zfGmA8crPGB//u93E9r9be2AV7zIZn9+S+zfcuH1q/GovnIbMfc2+57iBdH0qZTFkzqcHLTcSUk84v5acz9fPnWspOfrXJ+4vuLVdsllSCNHD9f5jZq/h5jSyFqhbXpL6/ssMBqY6OwPurnzGKI2gBEsAPDZnAE7OyURbfyX3RH3Xs//cuLv0hr9l+4AYT3fzL4+/s+0r3HzO1vEjjpVq6jYaMj5eyE9+Y8+WOqzS3ZRh8fx8ppg3qewmnq5xFlXcqFoqmf18xixM9B1t+WADAcB4eSvYmxFZEs2Yib1ysTX66GXnBB1X2UpkW8dHanaSDYb5fuX3zmvc1H7/+k2Id/Dl7Z1b/GBhBJ4bm85aPyABs8KB3gO+eMpUUexMfvKoIWHTxN2OtRyjdEzqKcM6csP3XknPvMzK2kRY1HNIsldFbIPHUrLUIZJOrf5x8v5h3Mo/9R+iCAl4lLI+rzqM8HZB4tfp7esjrTWIsGcC0e/PS7+ZBex9r1N5M+/49gQeLNv+U+PDuBB/3aO3FOjKHNUybUbV4WY0t/IdJtCHyK7Uy1+Jjw84VZFY6vr1AtcL8Qkm8iHhu9xU2jg0kVOxqGW/T1ZLAyJGAMYcyw8YzahOlnE+9v4nXMNpZ6vdIijaGGYaOBsN45cWvnFifx4Fs+2n4YZFjLiS8z5fM/ex+7N/2We2BxvfmlzZ7bkLA0LKyVqHhIxsEdUUuQnyvLzBahwHqyhdWGJZ1Ow/zksnxt9XcNRWQXWf3cv1xaPJMWTsCIJ9AA1gCW4btR72NYeMb3E6GT7PXyzyvZNZSxCWSRYo4DJLu+6jbz65pfuu+33AOfvY/daz4ks+flAoLfoHvTh7t3z3fMv3EbacVLQ3LkqrIFLldq7G0zgIUlAijjPULJTbRQYQHxATqKZ3ExDAvTWTnxNMMCi94MzAPMLC7g+JTq6F2gXlf5G4m+P/usotyEFICRygRExuBRGXvkwaMIiM7M7WxzuPmnn33f4mNpbSc3wAMi5iHS/9iH5BXNtv88PLakE6aTzyIcZ4Gg9FCMZLFMHuypbaB3sRQB1Mg7YNgAOk9Oj2Xpn1GY8EpiQDPeyCwtFwGj44JiM5hiA0gZp2Tp2xAQZv5cXy+fhQjD3yWHk6Xmtco4QbxwZoQGq83GvP6P38MvpzUeb4CI8H13jd2djf9cszCvcGvnDI2V7EOOjyoLk4qJtKyWIlGO88fH+Yo8FWNh9stIPQN01ELTVHwvxz6Yhdkt/z1lV6U44R6VU10sdmYRpk5/ESyykkWAgPfimm1rXeu/PDfmjScXONSIYf/xE7y7vfL/cn7SvMKtXEcam0wp1cVlYWv1zs5BmPxqlCBNONWsLr7oi/fXzGVrFl/USo1SxOQujArkVExhzBDIGRNuVt9suDUWaBqgUXGAvm/6t2H+d7J+Q3mrBK/PdXiMNdatXDc/YV6x3vh/+fDP0d2v1p3a9N/3kdXdnM2+BAcLiGG4LAPAQcl2XjV+rqT0OW4vz3sBtVswx33QAtRhBWnMTTcBI8OmNrkLySL7wgL0C4bCMhBYdkDngYUFZgZwMuECoiXwxQnXJ90LeqxAPxZSjx3K4mZuEERAelo4v25f+Zn3bj2S1jzshAfTaVx80M7MPBQsYlhEwfCdY1isEhxlpVtt1qbOMlMMgeyWBZQcAWMT1kFGf5MyujcRX1AnXrsGo/6WTr9JJz1F++nEW2DWAGsPvP4W4t0vJ150PbD2gkUDWCtojGTWIj2nLaxDSguzDMqo924Gmy2s4Q/ja5RyVhGBnZk57eyDes2ZIsMf+0h733yn+bRbekfCcgp4Z47nCzV4M7YOMnbZ44M7gZpVLUQRabNidUqwJovkmW/WMj/vT78ZXAO12cbYFRy2wM/cAfz8XeGFjlrBb/4l8KVnBCdmQOsID4EIIV7gBPDC/nQ7n1sDL8PP3ldihErswGKl8riAyQ44u23s5qB7yx+/d/aZ+z8p1lz8SriLoXkfbairCmPNPn4Pt/jvngTB3n9LlnQPKZsou0qUuZ8CbModW55YFkUZlVv3z1U5MWX+LEWqQFPm6sNpNAy+PJ34xsSbBWbx1M8tsHLAf3cX8fN3Ec4L1p1gZ0b8j/cSLz9LrD2x1Qgaw/75GsveeiS30rsWM7FpaxhIWatgfp/eSgyHV2gA05j3AcDFr8SXedO/kRsN/TdBswPvYh2Xx4beAlXhywo3qaQ7QLwsrYj8NSoScozPL2BozQMosxSWJ79E6lAEaRDYiPSFTSAwDAhfYwWWxEEHvP0O4O0vJjo3wNZewmY57Ih/9ReC71wDFlbQ+XTCCScC7wEnhJfBCngfLIVHOP1eWwFRqaIMSVnBo8lcQ56SisBYCPyRePOSz/5TXkix1buaXbMrzrmMrpXl0DL6nQjDgpc8HYall8IzZ767dkpRBEyVhReTnoPFyVbWpAIDTxWAksEw0U+Xp78/9Q0xnwGLWQjyOgD336UWv0jJWgecaAT/4l7ihaeATohFQ1hLWCPx+ZllBQlGLrEWU6CTqJQWRMcF0wEyxTs32zW7NHiXSgP9T4obvHFv5jFE/sNNA/mDQwo+LvkuTp5mqcCy/c5WVcPSFUjmAkIUnwdCUrgUZsGfmGG101sw8Xdh0dlf7MYA1hIzA8yjqZ/ZsPCLBmiFeMdLiL93O9G6ehRmCGwccN0M+NVXATefCJH/VpNcQHADlgKbgkwOC24qaWG5sanqHkKMDph2q+r3DJbF/yQA8G0fldta6/+S5A3eBcKmzt+p6u46apMSlcgqY6m4IX1GICVSRKkiWVPmvwz6SstBlCSNgN4xbvO+gBNdl1EXvYzIGwKNCX7bGmBmBTMbfPjaAz/zIuIttwKtk1oVWOFlhBfBYkY8cwR88EseV9eEJdD6kDJ2TtD5ED90HnAuBYEc3IIM7mCUNiIvK9fIJTk6K2IaQ+flWenMD5qV6e41M6MWn+NcvN9FzKwAFZijXUFKHaW0Qf0ulsJB57sUJUhkps3fKECMpFMaydJHqitTRfogQ7BnB/M/s4K5DVbAAfjZO+LidzLG8SVH/CQWi1at4NwO8M9fTpyah+uyiOnhzIbXaAxgyZAmxhWrgkGsM5VYsJSmgm2C9J2XZm5u4Ky71wibV6MBhPBkXoGRSk49egPMS83pvl6dB+lxhBKfLSg9ZQ6LceSf+Tmpcfwkc/AsgKAMMk6oHyWa3bAJQlUvLMasIWYN0QF4+4uBN90MbLrcNOn3mwCe4RYOytFGcMsJ4H0vN9hpwr3nFv3CpwDTMJSZjYkWrOYWYnBaKxPXSuEaS4nXz9MCgubVBuJ/xPuwNYYgSrLUYrgNfnYwQcnXymjX+VEgmN6A9FajDxCL2rvmMIw2oBnDoywCR6lkAeOaPBUky6xW3xjBzAhmBmgF+AcvBt54E7FxMgajNBReMdM+mueDFXD7SeA9Lwv+n0ywscQgVPqgkOr9laXqjHxe40oWFrwScDMwOfEjRiin9SN9pHLJsagbxwFcf1qZsfazE1LmKUXw4qEQQSYzmv89f1+D6/FT2UPFtTCrmKYLLTnqZ8IitQL8gxcBb7yRWHe6mlMUwCo1kf59x01gCOyvBHdeR/yTv2P6NzNkAvHUG4VGYlzmHjay5AFeBQEd3fq0AiD8aTMj7/Rt+FN481KJwzidehQIoEQOk6YISsWsD4/Ni0peJFtoVNzP6LnizXMaBKoRQnRF0Cgz3ETTvPHAz76Y+NGbEBZfiiKV1C46qzX8tEkJYG8peNkNgn98N9EJ+8wjsYNMpQbBqu/n2Eqr9fHqQ/v8ENJ1AlrcacSYU+IlUlbyA5qZ6MzkSZGuDe+WiYc/wvfZnwb9s37u4bOMOUa1GAQcQk+iXp8YnL5kAaEpKn0m+v4EBm0E+G/vIN54E7Buhzq9PtUlzS0ANDL6m48U8BTJA8DVI+Dec8Q/uovYCHsama481rgKI1xFxlZYVCdVzsDo70vxAGhONc47yRM/feFlTFueyL0kPXPy8drMp7SIGh2UkbMSFRiypMmz7BNE1Q+y3qSX4ZEs4lCTBYTAqgN+/i7gR28mlptKLho/Xw2sklq9HqjSwJ89FPzwjcSyAz7+CDCvBayVEnr5opoEFMC5gTBalmZFkfG9k5zqJTXCAccRtxSUFzmmRNvTuFJXULGbSo7JiL5VNneqh/sKiTJ9PB5bhhq7BpPAGw/cfyfxplsER2upbHzBsderYPCKSmXSBvDqpS8fCP6bm0NB6d99K2yCrsJbLE+ECEfXRwNwUgHwpSjKyxBmVPzJMTn3OL3nqNqmyYuq560o8DCrMo92toxPmoZ9WYFHU06fuYAKyYJFBmEo6AS49QTwtluB1SY8izEFs1e7gKJyl96nLyt6meuTfvMmS3vxQPD3byd+6Dxx5CQn4FQYSTowZDVLyFHWKUa1CNAM7RpSLdNWqDUFN59Ft+64ECFTdR8JEa8UjRklXiCsI36jjVhpFmHR1MGCgKqthjHA2gFfviC4YXso7Gg3YwjMIzKYgubi0+enT/HQxKXYZ2icSfe9vC84ZQYUlc/FpFb3GVVaZZIWNXqOZtRuLXl9nTVSZb3hbdhZxQcYkRU1kZR9W0OwwzLuu2MR3bLoB6BULgDHJNHjytIewILAtRXwiUeBW3ZD0GYoPewQOXZ4063EHTcErB+q+il60Tn4QBK4uhR8/kmgk1BPsBF8StXGqyvgTy+HeoPzlW4g5C541OOoWEGjAljZxKOsbtP38lUYuEjt2moFmQV140bOzOzXeGw6itNMW0HdBUndl7GwSBqDR8Ut1EAjiK4uhtO+1Qg6GHxrT2AY6gFG5eNHLfBjxqAxwLKVvhQ97tYaTrmBYNkRn3lKcLUlFkZblaFbaT4LLqdD3swi8XlKbF8qB1JYsdITahwUSS6gYlaFOSENFS56pTREjH0Pa02SpdFkXsiQKYuj/Z7kmywtkuVwGsj8Pl5/vCr8TCwawc5MMDOMxaJhoUMZd0j1RpG/qIMTWUDJpG83YXFnipLp44NtpIStVdEn7RKRsR7BJCUubTxWe3VGJ6sZdchmKWA0z6yTPzUXfnzqhp1dvnmyTjNhpZGDExSyzMIoQsemA1ZuwNENg1ndaghLKQpPg0qIBp8MgHksB6f6gImYRuvYeyovg96Bz+KjsDNTrp4M3dwCcy9YNEPq7NX16STPFLzkPn4EdRfSOPWFmHAD8VfNEDhJbz7TCUkfulbyLNu2yHGSxFKGZ4rUMKJpx8tY9uALchGJFBkLYa3gYAO86HrgjTcDN50IuP3XLwOPXgMuHAX61tyEmnzyw31KpcCtnggSiRsJKvZCzGKXXcDSh+BZesQtrF7/++ADIkuImDehutgDROoAplLwAGlr8y89sKMPSMmvyFzhhCUlImqqLQBrihklwFJpxiyDKso0+0Z3j8sEs4WxCORrWSf7vuGsG9lQcNASP/0S4H96DWK1bXjkqgMeuwZ86TLwV5eAb14Fnl0DRwC2bLj/XL2O1axdBjeQvmx8XRcRPzKP5hHpXMkS+GhePAKNbBY3V/LtXobPtGGyCgW+GTepZJI0hXk3hUaSjLU4RpoGABpw2sSWD2KlFCsTuEEJPoh2MZV0rVTUoNR3Lou2ckPgsANefSPw668Lx6PtlAtjWOR7zhD3nCFwF3BtDXzzGvCVy4KvXQGe2A/PsRZgZoOraBg4gTYWXZJ1tCZuUAm8f6NOa8ZEKjSBvITYwQJoGKuhEk6i72VgAkdwXGDr1WPGZV99ODXt0qiDJjUL3WcBKhqdatoocQBWdlel2yZ38DJ6I1X8h2MVjLpF8SrSM/jHLw3P2rrgt7338cIQm3Yw0cYA182J15wPNwB4Zgk8dk3wyFXg6aVg0wEbT2wprkCii1sOGYNT9f68OCQjWpz3jFlF2EQi0ltDTUw9NnLXmZevr42W2pGh8IeyzpN+bqh8PieoWax075b5aC07GOnpFJ276c2aSh8BWY89qOIEEtg44taTwA+ek/iBJTJrU+ApA/wpgHfE2g36QdYQ57bD7XU3huf+/oHHF54mvncALJpYnYPAIZxiEcIJ4ETpkvUxhAz+W1KgBXQSySbRasBE2lrkyphe5qG4yL7CNyvS4Z4v6VFvy+LQqNmn7/H6Nv06JeUMjiN1Qb3LlhOWog9CzJTcS117TyZih7K4l362Bmhb4N7zwM4sBFEBPpZehiWrJPWKGvGfXtB6oO3iaTEG1hA37wI/fTvx8Lc8rm6I3Rn6nL6Jvtb5cEubrOz6leJQdH7Y+JZ5zGNincSaQmdIctLJCByTcQ1ilJlJBVUVHQOYeuAmEwpYnOjlL7HnEVrFXHevRCClSFWIY1A8yQUbfvjmtLZ+yBAkZwznGESUVWH+mt55eAesN8C1gw63bc9wrR3eZ0PCm+DjUxCYEzSZlcq9sgCtV9Qug6y3QiSITJhOaRokK2lCmVl5Ua0IMom1l4Fgmf5JlgZyQowIz8G8LStUFUtRJ3NWaSbhA4+0h4ZAyqhMwjD44LO7xCvPSI69i1Sh0GEjDNp9CagZXpd48nKLw43BbD58uHRqbQRqEpM3LHTcFNGipIVPbWRdpIhbGz6L0SdSyeIE6xBWy6e0L232ElAps4AKYCZ1A5z51ia7NKYSVdaaNrQ8S6G4qdU5c3mTPAsoix3EmMKcqOWmrJNLMKOrDnjNaeDsDqPfF2CiPo+KXJsovkKqjT5xqcWzS4NnVgZy5LBjbZZ9WBNcbecDcAMQnQ/UbgGxMwMWjWDZAgcbYtVGPuAmxBHzhjAxQ+mVQ+KGsQw9A0DMMGJKmBTSqFx1rQAmUg8cdQBZHrqmrLdnsJwMJioTTyqCC6n4a6lp24yqNQMhgEVxnoXP11IsjHx+IfBDN4aP7yRnK9VhZ46IEalMbQxxsPS4fAQ8cUA8ernFnecWMBHEMbPQGobo/zsJ3T7OhTJy6wT3nCPO7g4Oa90B19aCK0vBOpr3pQsuYRaZx2SwHM7HhhGGa2cYdXaTtZT8WpRGgGMdylwRxVQQRKYNIGM+WaYFkNS5WVH94KRwR+EqpD/Run5AjpP9PudWsm0GOb4PAKfmwGvOy4gNmmPzWhhay1Iyp+gIsHfksZYGj1/rIE5wcRny/1OLAOJYMySgfWOHAPsb4OZd4uxuQgiDTZwZ4PwucX4XuPMM8NoV8Ph+uF1cEVfXwLILn82asPiz2EPY08QBGB+qpsl1iB8Kp1Kpmur6XYr6p85Cg8kuLma+WpS4jlQw5eN6+acAnUHZK+/5NkayQlOqxkESZ06wcsTdp4nbTg50NBGpxjGiqjZCffKH9+VjULe/Cejcobdo1wbnFtJfyCYydp0QGxdOfefDd+eAriVow2kGQiOJdBKJnoKzC+DsNnDveYPWBczhO3vE4weCi0vg8krQ+gA3OwnPY0yo2tHE9+yDJfEoRSHi9pYKjeyYZtwGFfHlet1IyppRvgOMKoawJAEUvSAJciWxcoKVC+bVMjArvYSg68QstGH3bU8pd7WEd+H0WxJtl4iXUqFpFTh1glQLGVoRYGsedtrV1uLINDg5C/h935SB8B47FzbCxofikwjRtoK1I3Yaoh3NMAgbZd2lYDcAQrfuAreeCMfh2lrwnX3iTy4Af/5MaP6wQS081GT68yFKcrfszZ5QaJlSYQPQCId+uXxRJUeephiZyLgPGbGzhmsIgw/ceKJ1wItPEfeeFdx9Gji3HSLqpw4DZv/FS8C1TTD1VJmCQcj7X3O+IqQr08VwUYCDbllPmcCpLWBuBJdai/MniK1Z7N6x0qdvPvp+iad/7YBlS7RNWFTIWPlL15t9BJA2AI42Ab2xhtiywKvOhNtnngR++9EUAAdX4AHQC4yieBMVcaiCF5GVzWUc4DdZW5cMkTc5MTDBVDp+K3GeTOD6MwIHjnjhCeCf3A3cdyuwZUcJId5xh+D7B4JPfAP4T08Au80g1tB54OZd4CXX6fUv27UG9u6xdQo1QWQxN7jzHHDDU8Hy7MyjGIQJbimlos6HwG/lghV4dim4dQdYzNhrAGhoGFIXvUoB66YTrFtgbxWs2xvOEk8cAP/X45E74IbWcRGAflgTwxzv934sqVfhvynDPWrJYtH3V2vZUtvP5ERLY6bbmxsDXOuAN98CfOjNwE/dDiyMxAvgsWqB1Uaw3DhsWsHNJ4j/+dXA++4hlj4EXg7AngPecGNItzo/1M2TC5AKW1lqjceSU1qcALefJt71MmB7Hjds1PShSpdaH/r/WxfSu40D7jgXEDXnZEQU9VDBYUF0LdnGnRM8c+hx947HySammqyAY5XfDfRmpY08obaS1q4Zm3fJiJ6iCwUToiEsBQxqpsYA+y3wthcSv/HacMk3neKvxxy3L56IYLURWEu84yXhxP/+E8BeC/z0WeL+O2KJVATiJbugLNrYJJOmzMn5UuyIdQe87EaL67aBP7soOOgI49lXBCUWdjZOsL8OSNrP3A3ceJLoHNCp9xKoATKyBHomiG5tSaHUqvVYr4AXbFvs7asWW7UWffPNFN7F4xoIhvVqcBwmbyaYqBWiR+15UhxoDbDyxN2ngV97dSzZ+pwCRhkvBmIQ1Arw+puI19809Nil0+KcH+PwqlIl5WyW46SLJTzn0crj1usMbj5p8PiB4Kkjwf4m+H4fsZHrFsQd1wF3nw1so7YLGzqN9UDROJqJRKrgKnvf8derFri2Jk7P6uAYjwnsZWKxa70FYAEFl4594PgJWMELSoCBlTIvo6kRAX7lZaE23zoMgyMqDZZZ3iEIYIsL9XnDsHlSMcfXdIgk71aaWuxRgSgGPm3nsX8oWMwMbj9J3H4qBKcbjz5DWShm0HItcF4yLl/u+0X1DOrPzEglG95M54mDTXAtJ5L78QPFbkjNB7qe8QPDJ8v71WJQxuskCQcYVfKQU8PG3HNW2PDVOQYwJggovvoc8NrzgVZNqGClcvIzypP6ueukkpxKAf6UMwvGo1yyKSVFu5d2QUdrh6NN6hQ2UTsgBGLLLoo++bGyqX4tyYJUFgFiXrgyJDad4HDjse4M1lLGXOw9sZQ4utTQWJUFmIF5r+HvRpclJwW7WHIAJB8OUuMNquCl9cAbX4Ae44bPG0wzoEb3G8lYe1AKWZphMEUuQiQV0Smw8hwFNql59aLcQtu5zHly0qgUY+y8qN+L2hjSE0n1dV53wN4acCCudQUHgDnlHFO9ASVEfEwjTVPz2VOJtBRznwb9HZVPR3JpL8JMYGsO3H197ULJuDk0UxYpZOFlovRcWAESx8jW12MjSj2n1gUvKni5bAdnaZOk1EAcknGtCK6/nA9KIgdtkGt5tiMgPohx6s9kmFkWUaKTIz0lKWV+cqvSZJr3zLV0NKdD55pSWIXeoFJyvxM3y5YlTjbD0erNXyU6Vuq246CNgtrxlkrvgVSJidPxgBQqm2WMMGr+KLgFUiFbSHFipJfWK6xdvK6dE+xviNYDSwGubKTnHKIyJscrhE9YF9eWWsVIKYw15FhrR8pRb5WAQu9yeQ4hR0vEmSWq/Kr9sN50U5wEkePjuMqJlqqAomQ2U8CxPqHknU9S7P7a6wrqlKwhCMzjm1r7+MYJDtsQHx0AWInARqq5qMmp0huTYV5QKVGP2gSzCoG3ISc6fQozWxuWBK3Br1xCDv0GYcQU9A3uYjwosmafc58n1WxhfNUL5ZHKJhqZTClYtsREhlKvv0vvAjGpFSAVq6JP17INlUWSuOoJF7ERX6aMKoBMegzMJrMVAtkT1HBGttI4PwQmizjlEMca3ZgFj9+YEN12LWAaAR0y3cD8OfncuXvxKbUgnRTtVDXTn8nX14YcUG8wZmYelSlgIsPwpuM2ykgCTzln74PI9LIlxBCXNuF1neoR9CmQ1IGoDEosdRZWxcSr9TG1UaklCaPW958pd04MXtI6Na0H9lbSt2EzyccoG+pHzrdsvORo1IoUPIBMlyfTFhjosFIx3zqCz1LKpI9YijNqkIfH0+g0QloTkQrmPzSeOgGOhNjrpBd90PoCXvX9lc20Ugyf6uf8mOnpZU2VfUs1bFnGdG0pcs1sNGCpUSOCtQtNj3trwFjBqa1BX5dmqJLpPv5Sq2hU5tX5OyaCr+wMsyrpKRP1gVyzmGqC8bQ57d9/1PpxfqgBAGFWQC/+XBTgWgcsu3DxnnWh0LQVq4A94ZSa18DcsihtgWzIVhpjO9FK35Tj0RIbaFhMZn2DWSZQUJDGwgaBC3/QCp5cAufnwNP7AePfmYXdZGLnTSKEOg+sOkHbCRpLLGYcGinGkcDxsaI8v0JQTeamPN2iAsCaik36/DNLHKw8rhw4HLbSE0YbA2w3xIktg505RxDwuhMsu3BNLkaautMVRBZ57hQTmGPpnBGVT52fphRYGs3iQ2WKZoVkqHNkDZSktqjPXwZ+6HQgUD59IJgbwdwGTl163k3ncbj2OFp7bFqPnQVx7mSDMyctdhYmsHZ8Dgr4Wl4v0zOEpDrgMk+SpQh8pBaSFI2Z6cR/95kWFw8E11aCo41DFyVfthcWpxYGZxxxogN25wgEUQLLjWBvJejEYAPiciySORWHaFFO0eVe7eJNTtkjj1Hll6IzqIQQy8VmTbq12pSQ20UPYKcBvvAs8I0D4IVbwFVPPLsUrDau32CpJLzceBwsW6w2DjMD3H52Cye2LHYXw8Aq3X5dazQdJoTlo8KkMpSKE3GGTFmQgosvkbTROeDbl1p874rH45fXeObaGntLj7ZzaAyxPbc4sWPxonNbeOVtO1jMDNYrj84DV488jsSg7QRXvcF+F3gAIjl9XIpunQTvltwNTsxF1uXSxCNoDI8JXFKPP8eqHKgwUDUzqHdecf7M0gk++m3g1+8h5kawL8HErVpg3frhtnE4XHZYbxzmFnj80go3XWdx/roteBl0eqcmjteFLmXMCK5iSqyniFOpo3Ke37vc4rvPenz9+0d47MJRkJGPDaazxsC3Hut9weFmicON4N4f2IUIcGXp0YK4unRoYPB0R7RBuSNvvSuOcw2QG81z0B5AUGV1N2Q9lS64U3m/gBm3Jmf6QDLIxiJ20WxZ4JF94H9/BPjnLyKuXwSxBUGUSY+nrvVA5wZrsr9yuLi3wauabbQORUWtKPxkJpt1WthEbi5jGqMCXKZZz40hnj10uHAg+OoTR/jW04d9wOadwMVVTAMijDG4sN/hjx45wPU7DcQYXNx3MMbgB84t8HQb9IJ9MYiyJszBY8fkFaXkiaJfM2L3soBHy35+5u1JLILAEgNPD3QCnGiAv7wC/MYKeMfNFi+ce+w6D+uBNYFVqE9i1Ri0XrDVhJjh1O4sdMuo5g+pFLm9atYc3lAOolBVR0TUpHLk7dc58JJfBJ3+OgGuLYHvX2nxxJUVAOLKBrjkZzgQC0cDtsDOBrhlB7hjTuzG17qw1+FgIzDW4gUnDS5siEtt7B4uthurcwMjACR1YRBOAXhq0+dQsClGoFY6h48B7UaFGClEpdImeHoFfPBR4OaFwR3bDU43Atd67G88nlzO8fghcLAW3LLl8eNnWvzA2Xm/wP3k8UIEWrROr4JNE9o4wLo5Fl8Tth4/dx3/NQzu62AteOraBp0TfHvT4LtuC95YzOah2VQIrAFc2gi+c1Xwo+eAH2iCJdtqQofymgZfOjLoZGDZSdm0PxpRW1C+VGDOgrJVYkN9LWBk4k1dilUHg1L4H43U6tTJYDxT10scrEjgqTXwnUMTePRi4X3g1BkQdi74swPBTScbvOB0E+hWTiaaPwv/rZW7pFDr1DQsmTb9eI6ZfOkDOQ8ctR6HK4/HNnN8E1vY3Wkwn5mIBxA0pk82Nx74w2seL+0Ety0E3hBHtHhq1aBtAmFGs55GymmmUjRTZnyE3B6DUjEJRBxbQ84QjmK+QyZXItU6uVQEipJ/WzQx2vVKSFkMXCSN7Dri794+6+lfXuqNjiJj6Vlf1I6lKM5gIuirQ7n1TMJH1Mca4Mkl8Rh2cd0Ji2Zm4nCoiHOYoTV7JkDnDB7ZCL7VAfO5QTMz2LJBkMKjnOs6ZFOGJfTOapu+sOilUMQUTsUAqJ16dSGTSe21aAracS9gxIpAcjJPflxfSJQxRopy4hB6T5zeAX7yhbH3z9dUsphxAWSEv+cBji96BFjFAiSzClr1g5UCU2OCvu/3ZYFme4b5FmGsiRPItPT7wFFsYLAdVyhkCQEl1IdOKkCOcNq/T4lhMhu+weduDeNo4Tg58jPJpvhKT0kWm6TAMPLboJRBdKOjV5StPQ+89lyYsNG5wAtMAVlSFxVInYVTmSKqRZyqbKEiuRQZHylh3v/mESzY6d0GRzNgLgZNQ9BGfUHDqELOvu8fme+OXUd26IAWHWRXxvKWmQGKeQJSYWwPQ7SKCmuckZDx+EdCz6ZeFCpbtsHxFE4Wk7GTBdHzevuf1fRMYwLI8bZbCZLYdClCl0F6RdAzYUYNFzVItw/8pNpBPLB2JJ8JIGooRt9/oPQFBbjteoMfv32GFQ0W0fybhjAWMJbZXOAmziIyNs4MtNFFFEW2qcXHhGxOed3T3IPyOvcT0uNrjpDAkgQqtV2XLpzJpVpHuWopaqxbp3SG4ePfYseLJ3F2G/jRxCP0EiuFrCp76lNLVAJSKTIFSpFfa0Ioiw3CKuePid1EABb4719u8NhK8KdXBOe2TX/xg2Bl6OhtJTR6zBimkqRgrzbxS8rGj6oamyikcDwHgTymL7TvLNIn10zsqMJClKPWS0lzxAndtVKyVCZ19yNbLdA0wFoEf/dsaAZpXZilV53PMwHojJnGBd6flYulkF/VqvqVySW9Akn8z4dmktM7wAffQLzjdoOVAFc6wb4LbXDXHHHggdML4IUnQr/hkRvkYY0276yQOEvr2k8b57BupbUtuoH6CWQcxOwMgMYYjLhpuptUiiAQx9CjqmLGKJoUCzkYHVAaVQq+L57+TScZUVXr8IzFEGVyaALKUTciIwiYmuNX8gBHlcBBXEJ8AINu2CH+1RuIL14CPvcM8P2jMHrmpt2gZPKq64ntBnj6CPjNrwk+fwU4YYqCztS4BtYD6DxQHOaBjOX6OFJhBwR8x+edFIO8MkjVTaBIgBY1zilYpXgSigbJjMGtfDgRxJSvmwEfez1x/RzYX0rM/4e8V6eWXp573rRkNLG8Z0CKjKDG3Rvz+FR7VlJRQQiotubEmW3AzopldEHKdt0FnOPaGvi1rxPfPRJsW8nYxcbkcVhpfRGHW+sZ38y0luLzZZVLhRoqH99U6WDMI/WMPGGKvL7A3UeopIaHfUXjiENSZgkcOOCtZ4jTi9Ax6+NuKs26TM01j68zqXcl+ZDHvhnl+dC5JIdo8y6fEKccrYjDdfCtKQ5wcURs+sxrJ+g2wJ1bBo8eAjtp2mkxg6sMAHVHcIYBjNJD1mHLLE3kAAXXhRgr3IMJ/p9UeQSFmHRF7D+JN+qd3FjidTdEcCiNXplYwNL6jPj4FUawHDfrB2M17slNJ2PGlKgRtYG7kPiC0rOeUovXhQPBvCNmhnFWoxw7IXw0Qo6VCmyqhZD1HocKMaSRUtMvnkZyoEBpZLCcA6AVv6RgDGnsIfnUHg3E8HNaqA2AG7cEd20Dy/Ugn54UQbS6trYi49ZGqbZ7yfOgkj8fRrqoi6KHa/eoYSHZnRpB0uItN4Kra+DcnDhhg0WwdnpGcBkE9q5aM7BjV3chzpopMdYmjDY0+UINA6By35CAGsYBjVLMDxJdnpCxuHFZv0yk0EElLMi+vvI6wnrB04eC09vE3lHI2xcz9jq7AzYTNqmXXFkVeO5GkBpU7QvNIzlGDlnUnIDyMX39wxcSLQwNrUcb4LAjFgti2wqOHDCbCPxqAt40Y4stagDXuBOs7F+iQjKnuONSqnoOLBIWjROQgTNHlZtqCXNUmEepCTMpgQmAs01Y8EuHgmcP3HDijjwMA/I2s8DWbOALWjMEk0Yrdk9N0RhtEt2uPVwgOaaDKBPOrnXkSEn8ZNzkgqMuYB1HneDAEY3RuIT0U9M5YfoTC0l3X1ErrrNcSk5SPpqJeSI9EDHq2ygw8R6+lSGHpAxwcGpt8hyiUJ2rU2vji+DyaqBkXTr02F85EEG0eXtuot4+wUMPa4F5AywssTUj5g3RROTNx6ZRX1T/MlcgoybAgWMvY7pvHjzKqO2rnoXkaem6FRxE8ciLG+CwE+w2On9nFgyWGyGZhizfl1KKd1rh1QizhvpGK3KWovFZpU+5Bl1dMkUzhkyMGCFYHUEofdAUTvfXDoOYIrz0fPjlRnDlyPUyqzMLbM8MtucBem0YTsTMhGkcJ7cMTu2YMIxZkTmkSu3LhSt1+kSOh2aLKoFKMbsA9ZbCGOyGe6260PsPEE+202a/JgnTZ0yqcUMqoNxoWpjJ+TFU1q4Z8ktmp1urj5edNpmApOpXY2H+auqVtWAyWZI5gccOgX/3NPGzZ4gDA+wj4OYzhjJx5zxWa8HVozab77OYsd8UB5uwx8+ctKHp0vOYgCAWiGS67j+cgSEwltE83pxUIEUrd1IEPeoYBkNZ4Ok2qo9Xo34W6F0+D5gV5XWyrugiE0NACOZIIEehwgThTCl8Zhcprw/nsuaTHbqStUdvGcHvXQAuL4k3nLTYnQO7Ith0HkdtXKiZwFoD5zyc89hfOzx7KHDOwRA4d2KG3dkObrphFkgmm5Qq+my6d47wZRybcft2n61IziOQISDN3IWoTCVunI0LvX8CYt8bXHGCxuboqIZrawJPkxYi2acUf8l43rJUBk02Na4ZC//XD3cUfQJyO5dTy1hMnJNp8UmmnH9I2eYQ/NFl4P95lrhxZnHbXHDz3OB8Izg1NzA+MIiPNsQaBk4IKw6Ages8nr62wYVrM9z74m0s1z7OLcZ48ZF3MUmhXK6vjff5UO0aukk1hUyk7FQOQpIHbWAKP7UJMPHsOKHdiuS+1IJCBbyYAvmdkvYZcICarHjyW0mDJvl3dZGoP7RupoypApmGXUjMl/UADKVA5nP1bom+f9sAG+fxzUPgq9cE9ILdhji/IG6aG9w8F9w09zgBD995LNdBXKHrAGsM7rhxjsYG1a4qYlCKYKpw1JhQgFpHCnpfwmV+ussl88eM+/QCHGw8Vl3gCzzZSgTnpJ9+kgs8Sh/shSpuvF9lcAaZayzXKn9ltTbFcY1HhRUstWgy9/eZToDq7NULyxhwDOLTzBTBWMio9cOWI0WMAmxTsLACB8HGAY8dAN+Ii7pL4MzM4AULi/NNgzOzBu1mjZ9++Q7uuXUrdBh1Ezn9yKUNC3HlsMNjF1vsrRy2ZsSp7QYnFhbbc2LREHMbmDwwYQSMqBl/Zc2eqvnzcBMO0UqAi60eIBk1kdOCE/1ia7HuIfYbEL+yXZ8TbOJRHY9aImbUhBDfgBY6IsfDo7OeNBmLMOscX8aNnF6VZEvyxVCqjTOAEPTztwiIDdNBOgc8sQS+fRRkWteuwf/wdxb4oZfMcLTx2F8m0UZRw5wmOn6ioNXGAd+4sMF/fvwIe0sHiuCGkzOcOTHH6RMNTm5ZnFiYPu3slURVt40U43ANgvZPn/61gkMn2GmGw1ErwVMP4TRqMjoVRY/jJpFkcWt1nrK20JTDn1hK44wshCgIlLlYMceaf2QOx7IoM496pYve67HcqmRs3rkRLEh0ApzYNvjFV4TA7+BIegXwNOVTpNIRXOgOtV5w5ajDU9dadF2INfbWHhf3O5zYanByu8H1O2Ej7C5Mn31szQIeMWswSMvH67rqBM8eCa6tiaYhntxQSfKy5wwyDsdIlgCVTdHHW4qnMWrYnfD3pVUX0VPDZDzIqZQYobL31bp+yUWXvEAyFG9S9Sxf1F5XVUFryQr0UvCJn6f0ARoDHLbAG14A3BjrCE5Tt3wdAu5H46YxcB7YagKX/9phixM7DaQFWuex8RaHG0ErDvsbwbxxWDTE1txiZ25wcstgZ26wMyN25uiFo1et4NJScOlIsITFqRlxoZOgjN4Da2aAeJVWszEcFYJQHLtSDyDI2wjEcCwCX+ndaPpijKmXcn19fnOfFWS7ozc9zLuHpYyeJTP9/eYQif5/+C7puxvuO6RaaToY4R3xujOEeIldtYrto3B5X46hhRaoCP88c3KBrbmF+HDaFo3Foh8imWoAxMYT3UZw0HlcOnKYNwbbM2JnbkMLuADXlh5XVgHxO7NrcSDENe96ebbeMRa1f6qYGkoUUrN8h7rNoGAASr2Bt1bZ7WcGVbh9YCGfVqFG61IehZkA4Xh2vRR6OqEwIn6wAGnen8R/exe7gdImCAN3R6/RAdi1gtt3DPaPANMoyJbDP7yuDha1jDT+beMEp3cs5ie28Z8uOGxvbeGsJ846wbkZcboJp9zGleo3FE0Qs94AR50HlynyB5Yt+ukfj688OhFsR9udYf0lu4NSLcwZShX5I3OFjgTPS22SSi4TF6nWRQ2XxZjX2vCvvn2JkkGMuSuRfjf7jHIbaqUp8hdlGcT73gKEmww3lXMHFhGxOwvDGi4fCc6cCGmbj7P9pOB0SWUMukhS6vRYdcByNscz0uI6b3B5CTyyBBYHxHVz4qYd4pYd4gULi1MzYJ7KviYPAr2yOJbEXkd8pfOxG0d6BNbIQHOnmu83ROsDjsusK3I8JYTIp6NzhLvkrqHJTDNRbzvV0Wh1iHQFdipiEQ/dYKF8WbIE8bt3Mer3QXW5txJeTQSNWIHe0UsJLeh76zBJ/ORWGBk7wuhZZgHSS9l1XnD50OPpI+L87hwnZh2MeCzivZwHLq0cLq6IL18DtqzDDVvEjdsGN+8YnF8QpxpiyzIifx6LVD6nwRc3HvsShDE0/4C6o0okE5xKy57cw5D6KRoMUWlb4agxp0YrbyAiJDk18nWoQeTPkE24RDGVsictKK5grIUnRm2p6tRP/BTJT3vaAG5wAV4LRMV5e3trwXf3OtyyM8PjVz3O7xI7cxOaOWJlEEYBVnoKF4nl2uPCnsP39gSHzmK7IbxzEDuAMYygEM0wUOPiSnBx4/FX+8R2Q9wwJ27asbhxy+CEJVoAlwk84QVHIljYoX5Mw6xxjfE/o0cxEMV9yl5IGaZKIq/0jcvYzBhcAkhjGkvv/LFyIlKe/pG0bB1yrKl9MlMXlQhylCM4fb/4UBagv6lF7IO8zuNTjx3hh2+6Hq0HntgT7M4cTsyHQpCJ4+Cp4N11K9hfe1w+9Li8Ap7Y8zix1eDKOqh7LKxVOIgPdj426hkKGt1YA+DZFri83+HrRwwNopagIWaWmDFRv6hQPSkaPKSHdPuafzFoMxvigbEGsmiEDtNT3ow1bODcHq05Be+FJKWmvcgpnhQH0kfWNDrMd6MSnUrTrlKzhKEOLpEP3FHWIB15eh+i+T5zCJuhA7BjgM999xB/fNsWfuTWLVzYD733Fw+Cnv/cpuAyxBxpKtfaAUed4NIhcPHAoQOx5YEvPnUEE1WrAlc/5usJu5Zo2xVJNk0XT10/hMCIwMLATs35wXgGfFa/BwopX44ZKZmWEwdSSUEBV5QToTX0zu01HfDofMHXuOUQg0ghhWXUaSaZCztWVMMYO34lNQ5GlS+fmhgkmFHj89E0mtVqTFj8sPt9mKIp+YhYiRtC+sqWx7/+wmWc3T6HF56a4emDDqtW8OzS58NQkEa/CY42gr21YH8VLNLpnRn+89MrfOOZI2zNDYJ1ZN+3JnF03NDhMlxoCrPWNfpkCT1ETOyF5KhnmYWoFkxkWBmMJmia7CSzmL0oWadDLu2XLZLYOemWeLSh4RVy3PRZ0wccaammGrkQLIYU0LBX7DCeYTMkJXGqQRI+9gLKoHUXKUR92pC6ZdKm8UmYVwZMWUQwg+DaqsWv/+EF/OobzuEHb9zBpYMNNp1gFUWoNi4EcxsXZxC5gBvMrcF8NsPXnlniDx67ihkD9gDDfu5f3sAXP4cfZvym3UgJ2EQfxqespydZJMzEKJRvIHr0dYHJIZwF04fjQgeLtrGxFiQAY680AP4EBm9lVtQcTriv8e9ZcsfqTB/xgZ4lzNlGrMiZBlk0A1Lg4gfwJAwMDCTo5tJEOfogoUoTRRcDmADvBVsU7K9b/Manv4+3vvgU7nvxSZzbnaHZeFgSJmoQgoQVgHMD5wR7G4//97tX8OdPXENjLYxNgnsmBGtOzX2HCYdTgjUwqueNfYyQ0l+jPrn0jzUIM4QN80ifRdVviA8EtS6QQamdGYs74ykVVGEKhBYwwJ803vm/EGcgoNGcvREphBViJ+vdGabQzvMYeuCCACJVBJ5m4xGWHs6Fcq53gOsE3gTKtHMhRXRxThAdg3n2HuLYy8x6L5gT6ODxe1+5hM9+8wruPruNO29Y4MZTC2zPm0ASEYODjcelww2+fXmJb1xe4uqyxfasAcRBXOjzN/AB3zCJXsaeL2FoYHRO3vu8FOlHiqrSLgon3VSxfpMFlEOakpFAyqEXxyvVjuc6xnBMHCCu+4vGSPNFt/HPmpm5Qbq+dWFUIRxUxOvTMgIUIH3XbHoSGzUBxKSe+mBOvQG8AawzECNwFnA2KGuJC00VrgkZgHOh5p8Wv3OE7wTOBQjYOQ8xhOsI13m4zsGQuH67waZ1+MK3r+BPHvWYU7DVGDQxjll7YNk6wFpszRvsNGEBKYAxtj+hSds4EUsMfFh8epCmH2aZGi4ZI/i0kMmkDwusfsbQIDtIygyVPypX0M8ITIM+hXkV9zjB4mFyspiZYbf2z25J80UCwDu/5v5gcdK8tdt3DqStsVsNcky6LDJTKXMRJQ1MlWEF+Vy9CPoEACgGdxEC9m6AgZ0XuC7cr+s8XBc2g+viz87Btx5d69C2ccN0Dt55eBf+vek8XOf7gVNhLqCBMdEXWxtUPayFtVHowZqg8WNC71/osTfhfiZqAJiQ6jHKwBkD0EalEBt+Zy1grYFtGORjbHxOC9gm3S/cGF/HFPRwLRqpWUyj1vySCp+tpXfNycZu9vwf/tt77I9H1Fz+Ixu8VfLu7aombjFOLM7TY0YQHcmFYGAVJYDIymAlxZtY45dhzo5GB+PksCQi5ZzEkx6sQtd6uNagmzl0rUGzcWg3Ds6y3wiMMYQ0AonTnVMxiRSYOKHaGoQFagxMY6LAQ1hExpw+bYS0YDAM92P8e7yfbdJGQdgYTRw+Zamel/1QqrAJ4yZQ4EDPEaSMoj4C4yGN5fS2NEE9RgCmAWDNf+xp4QtnP7Ha8w9Za3fgneiar1CGse09tBj8oNH16UJnTXSjYsk1TM+d2rn7xo4IlCSWbioSSZjOneBg5wXOmcwKuM7AtRZd69HNgxUIG8TDteF7sDJe1RQk4zGCaWEMmsaEBbTpO2M6OCweYz18WPyhZ9/aUFZmOtWGYLICSUDK5BvBROgvKaWISvOEZXmXY4iNQwu8Poy9ND9EjLV2vecPF3PzCQBoHviMNA+9nBfe+TX3e7Pr8c7NNXQAm0x/BgNow2KCl4488xcd6wVofboRSdMP/MFhPF4o7xokXIBRUTxsBN/4GAeEDdHHCdFV9JsjugGf1R1CsYn9ZO7ob+MJNw1hGxtPcW7mewg3XhQbm1HS6DfExUyL3EvqxMdamzYUBmuS3EvB9qmWdStDsVnOV1DlYj+QU938JJr1Vfze/3EXLzzwGWmar745dX37D/vOvJPDEBKVTkjWZAhOTaGQYnrFGNkCwoKWwwzFKEEqKQpO6SUjtmB87PixjAFjKiDZPh1M/IH0755aFl3KSFlMpPe/UIuVzHk6oVrxi8pEs+T0m2EwhqZgDc/FovM3HLKhI0vUjMaJ+YDM+zFynIBjN07SdwDgPwwAX31zvPsDIuYh0v+jr7nfn580b9vsO0fSgjXFCukHQZSy8CWdLL05M04Xig1QTJ8qhv1JKSaheGIpSNSlQSrpF4j0CB28DGkpBqoY0hRtFn6XCMyadDrjtBNTodKLaqLRC2uYU86D9ZABvdMgEMpuavScg0IeMjvt7Im1HEg8guL0i2tOWrvZ95/6P19qfyKteZPHbO2vdpvZl4yl9V6EZYkoY6tyPGdAnfAR7i2qUZGlQDuLiRU54kSpKHimDWNKiZekSSijzTtUELVu4LSYQqoBoCBS9jRwjrUQRhNTqt06LLj1zEW5Mq5Qup55pU3K7ZDwCQWoJlKIRODHbfzGoP3VatHvkyL250j3zq+6/3X3vPlfls90HU3g1rDsW6u1MEvOV9eVQI11S8Y8kqrcK4v2MsjYpaQTzoivjwZfSI7995pAQySbq32oS+9VmVXI/CIrgEbUCNisSDNBxJTaUCeOOwwF4/nJGe6n5hhl8jwyIdTppVuct83RRf+//dt77K+ltS5aV4X3Pwwz/0Hsku5zdsu+oj1wDoZWy9TWZtazV6eIfqxQb6KqJWgSAzMRBw4KF+WRqXQX6TK4QYVKrehsVHN2gLxLaBCFGoyOV7ONM/195h1NGEXiecReyPRk0z/yDZAzsMrOZSlIOHpcbjnCxo8GV3s3221st/ZfFjFv3PwlDh++Hz7VmI0mlN1zP+QTd3HPd/ZdrvNHnJFwXoqxARMKGmqooTCTZRPVXCmUsbKYRrcKS0Dd7c9hZQfJNAlFokjSgObL9eKIMWdNAomGvWhi+jd70cZ4VxtuKAQWDcvATnoUL4kvZjX+TEqPxRyGSMMbuhYyylfNRQZrx4EQi4qucVJSES9mZuicP/Kdedcn7uLePfdDNEEzi88eIv39IvZ3Xsovt3vdr5g5DRrTiYhoSbReu0ekPp9HCRmkIkX2cSqzaIhSd5CFaNIQDzAqYWU1ck2fUpRryQiWUdsvMWdTsc4MhXcaXYRXJsSUmoej0DinzhEVuRbtAiRb1GFkHVGzLblrkExnqR9LW4riWXZmTrPZ637ld17KL98vYh8is5jSlKf5YdK9T2T2u69afGyz7x7ausHMSLQBzuWkKahP/GN1GNHQBcT4gYewkiM7rrFs5ToyurTmd0lOUUupVKGgLAz8BFR6I3Vqls1URinEKMNGx/CYEp7tJ4UXnTc9mBOfS/oJ40mGlnFyWCFtKxirmEg5mhft9hk72+y7h373VYuPvU9k9nD0+8d0yA1fD4g0DwHu57/efWjnfPNL62ecg4ihGU8ZqvarFzzTYdPmbdg9fRkFAKIRZ5GsA3ZMppBsAmZ6DMnncFt1GVx9Tb2exYtxgDXa49XSufRBJ1mfHO4z2v0QFwlzDVzGN+Mh2UzEvtnGi8DQb521dvmM/61P3G1++QHAPkR2k3WiiSvU009/4RvygN3Cg7IBfJdjBDXNnNHPLIpGOiVSjesZkpjh2dLzKUrVG7IoVFU/2FBV62MRYVUJom/8kHwTZJI4x1zBskeU5ZTPmtydMuHUUzg0CKTUx0SlhUV3smNjrJkTmxUe/J27+JBex9oym2OKyAIA94vYj9/Fh7pD9884x36zY633voNIRUG01N1V07MlH8km5VBEcvTYfCgzC2x02GlJSsZHU6tHrYqKvH2hT+QzpfHojvpKpQwRdakDqC2E5M9TszRSjJ0Z6xNoSojqtVRS6FI8VzkfwXnfNbvWcs799tD9s9+5iw/dL2KPW/zjN0B84MOke9+fyewTL20+uryyebN4/8Xtc00T80tX291Zm5+a01OOmRF18bwCA9PPOl/XAxP7o6we68F4G+7n42lJm8L1zRo6h5b8QkJtCA0XT0zgLjOakWi1DFlSTXaWOEa8sKrxxzyFFe8Egq1zTeO9/2J3sHnzJ17afPR9fxZ9/jGL/3zIJP3Xmz4jzWfvY/eez8lJd4t/vwje3yzMfHPgPEO9MdDYJB9kn0XoFUfZQ8YluVQyddOhGbX0txPuYzQ541jGRCWLAQsZ+cq4+VoLtqqpc9xOkQNcrMvRZGNpKlKPISkTD5Czk9a4td/A4gP2yHzgoy/lflqr57Ouz3sD6JoBAPzCV9cvt1vzD3COnzIW6A4Bca5LnEaQ1Hg0FVVM69RMMc6JmvK4DD105TBkmRZZlDyZqE4CLYEbKYWsKv5bsjLs87u6gum5fznSX/j/3uOI0DZNcwKQDnAt/oNbbd7/8XsWf1Wu0d/6BugRQ8CklOIXH5O3weIXxPm3L06Yk74D3BLwbScG9H5oXCKVPCjBqqRZRZF+amJNfTy73gC1zVHjVkpGgchxdykGaGleRCEzM+JSloMfi3F6VSXKJFomKdyjiIgx84bNdijUbw78Pq359951H//tF88+lWK1hzEgfP/1NoCyBg8Cks75L35PbjHO/UN4/oR3eG2zMKdNg765020A7/xY/752HI8Z11YWnoixFNZoakZtlqoefCWSydsI6h3EtTinzAFlYsI6y0HXnJ60QmtgZwM66R3QrdwVWP4pjfy+t/Z3f/uFfDK6Az4I8K9z6v9WNkD6SpGmBhne/ajcJjO80m/wetK/zhLXu1bupuUp70KVUXAMyUHKfoQKPa3SpV4VRpISfJmYfylqookU42YqcmtSCkcXyihZexzHG1Hr/2tpaxpSnOxxxkfE4SppvmC38Xm/wpc+dicfP+66/02+/j/PYzSeheOXhgAAAABJRU5ErkJggg=='

    const PANEL_ID = 'plugin-center'
    const NS = 'pluginCenter'
    const API = 'api/plugin-center'

    const zh = {
      panel: '插件中心',
      eyebrow: 'PLUGIN CENTER',
      title: '插件中心',
      subtitle: '对照内网分享平台检查版本：固定到 git 提交或用 npm 装的可以直接更新，本地目录装的改完重启就生效；平台上还没装上的，一键安装。',
      hubLabel: '平台地址',
      hubHint: '默认 http://10.1.5.90:8710，改完点「保存并检查」，只会存在本机。',
      hubSave: '保存并检查',
      refresh: '重新检查',
      loading: '正在检查…',
      loadFailed: '检查失败',
      statUpdate: '可更新',
      statCurrent: '已最新',
      statManual: '需手动',
      statTotal: '已装条目',
      filterLabel: '筛选',
      filterListed: '平台已登记',
      filterUpdate: '只看可更新',
      filterAll: '全部',
      listTitle: '已装插件',
      listTitlePlatform: '平台插件',
      tabInstalled: '已安装',
      tabPlatform: '平台插件',
      statAvailable: '未安装',
      statPlatform: '平台条目',
      statusAvailable: '可安装',
      statusSkill: 'Skill',
      hintAvailable: '平台上有，本机还没装；点「安装」拉的是固定提交的版本，装完就能一键更新',
      hintSkill: 'Skill 不是插件包，按平台教程把目录放进去',
      install: '安装',
      installing: '安装中…',
      installedMsg: '{name} {version} 已安装',
      installRestart: '重启 Harness 后出现',
      emptyPlatform: '平台上还没有条目',
      filterAvailable: '未安装',
      platformHint: '平台一共 {total} 个条目 · {available} 个本机没装',
      colName: '插件',
      colVersion: '已装',
      colLatest: '平台',
      colStatus: '状态',
      colActions: '操作',
      statusUpdate: '可更新',
      statusCurrent: '已最新',
      statusManual: '需手动',
      statusBlocked: '不可自动',
      statusUnlisted: '未登记',
      hintUpdate: '平台上有更新的版本，点「更新」就地替换',
      hintCurrent: '本地版本不低于平台记录',
      hintManual: '本地目录装的（link / file）：改完重启 DSH 就生效，平台上的版本号靠「发布」更新',
      hintBlocked: '这个安装方式不支持 DSH 的更新接口',
      hintUnlisted: '平台上没有这个插件，或这次没读到平台',
      kindGit: 'git 提交',
      kindRegistry: 'npm 包',
      kindLink: '本地目录',
      kindFile: '本地目录',
      kindUnknown: '未知来源',
      kindOther: '其它',
      update: '更新',
      updating: '更新中…',
      copied: '已复制',
      publish: '发布',
      publishing: '发布中…',
      sourceDirLabel: '发布源目录（可选）',
      sourceDirHint: '插件目录是 link 出来的普通目录时没有 git 历史，这里填它的仓库工作副本；填一次会记住。',
      sourceDirRemembered: '已记住 {dir}（每个插件各记一份）；这里留空就直接用记住的目录发布。',
      sourceDirPlaceholder: '例如 ...\\aitools\\dsh-plugins\\dsh-plugin-center',
      uploadGuide: '上传教程',
      copyGuide: '复制教程链接',
      guideCopied: '教程链接已复制：',
      copyBrief: '复制发布说明',
      briefCopied: '发布说明已复制，贴给任意 AI 就能按教程登记',
      publishTitle: '发布新版本',
      publishHint: '已登记的插件直接「发布」；还没登记的，先按上面的教程登记一次。代码要先 push，否则别人拉不到这份改动。',
      changelog: '这一版改了什么',
      changelogPlaceholder: '一句话说明，会写进平台条目',
      updated: '{name} 已更新到 {version}',
      updateRestart: '重启 Harness 后生效',
      published: '{name} {version} 已登记到平台',
      publishedWarn: '注意：{reason}，别人现在拿到的可能不是这份代码',
      dirty: '工作区有未提交改动',
      unpushed: '这个提交还没推到远端',
      noRows: '这次没有可显示的插件',
      empty: '还没有检测到已安装的插件',
      hubBad: '平台不可达：{error}',
      colHint: '提交号只在 git 安装时才有',
      openHub: '打开平台',
      openHubTitle: '内网插件中心',
      openExternal: '新窗口打开',
      close: '关闭',
      frameHint: '面板里加载不出来时，点右上角「新窗口打开」',
    }

    const en = {
      panel: 'Plugin center',
      eyebrow: 'PLUGIN CENTER',
      title: 'Plugin center',
      subtitle: 'Compare installed plugins with the internal hub: git-pinned and npm installs update in place, local checkouts apply after a restart, and anything missing can be installed here.',
      hubLabel: 'Hub',
      hubHint: 'Defaults to http://10.1.5.90:8710; saved on this machine only.',
      hubSave: 'Save and check',
      refresh: 'Re-check',
      loading: 'Checking…',
      loadFailed: 'Check failed',
      statUpdate: 'Updatable',
      statCurrent: 'Current',
      statManual: 'Manual',
      statTotal: 'Installed',
      filterLabel: 'Filter',
      filterListed: 'On hub',
      filterUpdate: 'Updatable only',
      filterAll: 'All',
      listTitle: 'Installed plugins',
      listTitlePlatform: 'Hub catalog',
      tabInstalled: 'Installed',
      tabPlatform: 'Hub',
      statAvailable: 'Not installed',
      statPlatform: 'On hub',
      statusAvailable: 'Install',
      statusSkill: 'Skill',
      hintAvailable: 'Listed on the hub but missing here; Install fetches the pinned commit',
      hintSkill: 'A skill is not a bundle; follow the hub tutorial to place its directory',
      install: 'Install',
      installing: 'Installing…',
      installedMsg: '{name} {version} installed',
      installRestart: 'restart Harness to load it',
      emptyPlatform: 'The hub has no entries yet',
      filterAvailable: 'Not installed',
      platformHint: '{total} entries on the hub · {available} missing here',
      colName: 'Plugin',
      colVersion: 'Installed',
      colLatest: 'Hub',
      colStatus: 'Status',
      colActions: 'Actions',
      statusUpdate: 'Update',
      statusCurrent: 'Current',
      statusManual: 'Manual',
      statusBlocked: 'Not updatable',
      statusUnlisted: 'Unlisted',
      hintUpdate: 'The hub has a newer version; Update replaces it in place',
      hintCurrent: 'Installed version is not older than the hub',
      hintManual: 'Installed from a local directory: edit it and restart DSH; publish to update the hub version',
      hintBlocked: 'This install kind is not supported by the update API',
      hintUnlisted: 'Not listed on the hub, or the hub was not read',
      kindGit: 'git commit',
      kindRegistry: 'npm',
      kindLink: 'local dir',
      kindFile: 'local dir',
      kindUnknown: 'unknown',
      kindOther: 'other',
      update: 'Update',
      updating: 'Updating…',
      publish: 'Publish',
      publishing: 'Publishing…',
      sourceDirLabel: 'Publish from (optional)',
      sourceDirHint: 'A link-installed directory has no git history; point this at the repository checkout. Remembered after the first publish.',
      sourceDirRemembered: 'Remembered: {dir} (one per plugin); leave this empty to publish from it.',
      sourceDirPlaceholder: 'e.g. ...\\aitools\\dsh-plugins\\dsh-plugin-center',
      uploadGuide: 'Upload guide',
      copyGuide: 'Copy guide link',
      guideCopied: 'Guide link copied: ',
      copyBrief: 'Copy instructions',
      briefCopied: 'Instructions copied; paste them into any agent to register the entry',
      publishTitle: 'Publish a version',
      publishHint: 'Publish updates an existing entry; a brand-new plugin needs the upload guide first. Push the code first, or others cannot fetch it.',
      changelog: 'What changed',
      changelogPlaceholder: 'One line, stored on the hub entry',
      updated: '{name} updated to {version}',
      updateRestart: 'restart Harness to load it',
      published: '{name} {version} registered on the hub',
      publishedWarn: 'Heads up: {reason}, so others may not get this code',
      dirty: 'the working tree has uncommitted changes',
      unpushed: 'this commit is not pushed yet',
      noRows: 'Nothing to show for this filter',
      empty: 'No installed plugins found',
      hubBad: 'Hub unreachable: {error}',
      colHint: 'The commit only exists for git installs',
      openHub: 'Open hub',
      openHubTitle: 'Internal hub',
      openExternal: 'Open in a tab',
      close: 'Close',
      frameHint: 'If it does not load here, use “Open in a tab”',
    }

    /** Capitalize a status or kind so its dictionary key can stay flat. */
    function cap(value) {
      const text = String(value || '')
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
    }

    /** Best-effort clipboard write; the notice still shows the command when it fails. */
    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        return false
      }
    }

    const ICON_REFRESH = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('path', {
        d: 'M13.4 7.2a5.4 5.4 0 1 0-.5 3.1M13.4 3.4v3.8h-3.8',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
    )
    // 更新是「把新版本拉下来」，箭头朝下；朝上会被读成上传/发布
    const ICON_DOWN = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('path', {
        d: 'M8 3.4v8.4m0 0 3.4-3.4M8 11.8 4.6 8.4',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
    )
    // 安装是「从平台下载一个新插件」，箭头落到底线上
    const ICON_DOWNLOAD = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('path', {
        d: 'M8 2.6v7.6m0 0 3.2-3.2M8 10.2 4.8 7',
        stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      h('path', { d: 'M3.6 13.4h8.8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
    )
    const ICON_COPY = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('rect', { x: 5.6, y: 5.6, width: 7.4, height: 7.4, rx: 1.8, stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', { d: 'M10.4 3.4H4.2a1.6 1.6 0 0 0-1.6 1.6v6.2', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
    )
    const ICON_EMPTY = h('svg', { viewBox: '0 0 48 48', fill: 'none', 'aria-hidden': true },
      h('rect', { x: 7, y: 11, width: 34, height: 27, rx: 7, stroke: 'currentColor', strokeWidth: 1.8 }),
      h('path', { d: 'M15 24.5h9m-4.5-4.5v9', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
    )
    // 打开平台：地球仪，避免和「重新检查」的刷新箭头混淆
    const ICON_HUB = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('circle', { cx: 8, cy: 8, r: 5.5, stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', { d: 'M2.6 8h10.8', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      h('path', {
        d: 'M8 2.5c1.6 1.6 2.5 3.4 2.5 5.5S9.6 11.9 8 13.5C6.4 11.9 5.5 10.1 5.5 8S6.4 4.1 8 2.5z',
        stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round',
      }),
    )
    const ICON_CLOSE = h('svg', { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('path', { d: 'M4.4 4.4l7.2 7.2m0-7.2-7.2 7.2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
    )

    function StatusBadge(props) {
      return h('span', { className: 'pc-badge', 'data-status': props.status, title: props.hint }, props.label)
    }

    function CommitCode(props) {
      const value = String(props.value || '')
      if (!value) return h('span', { className: 'pc-dash' }, '—')
      return h('code', { className: 'pc-commit', title: value }, value.slice(0, 7))
    }

    function StatTile(props) {
      return h('div', { className: 'pc-stat', 'data-tone': props.tone },
        h('div', { className: 'pc-stat-num' }, String(props.value)),
        h('div', { className: 'pc-stat-label' }, props.label),
      )
    }

    function CenterPanel(props) {
      const t = props.t
      const [data, setData] = useState(null)
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [hub, setHub] = useState('')
      const [changelog, setChangelog] = useState('')
      const [filter, setFilter] = useState('all')
      const [frame, setFrame] = useState(false)
      const [sourceDir, setSourceDir] = useState('')
      const alive = useRef(true)

      const call = useCallback(async (payload) => {
        const response = await fetch(API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          credentials: 'same-origin',
          cache: 'no-store',
        })
        const body = await response.json()
        if (!body || body.ok !== true) throw new Error((body && body.error) || 'request failed')
        return body.result
      }, [])

      const load = useCallback(async (hubValue) => {
        setBusy('scan')
        setNotice(null)
        try {
          const result = await call({ action: 'scan', hub: hubValue || undefined })
          if (!alive.current) return
          setData(result)
          setHub(result.hub || '')
          if (!result.hubOk) setNotice({ kind: 'bad', text: t('hubBad', { error: result.error }) })
        } catch (error) {
          if (alive.current) setNotice({ kind: 'bad', text: t('loadFailed') + '：' + error.message })
        } finally {
          if (alive.current) setBusy('')
        }
      }, [call, t])

      useEffect(() => {
        alive.current = true
        void load()
        return () => { alive.current = false }
      }, [load])

      /* 只认平台目录：不再列出本机其他插件，platform 视图就是唯一视图 */
      const catalog = (data && data.catalog) || { total: 0, available: 0, updatable: 0, installed: 0, skills: 0, rows: [] }
      const active = Array.isArray(catalog.rows) ? catalog.rows : []
      const visible = useMemo(() => {
        if (filter === 'update') return active.filter((row) => row.status === 'update')
        if (filter === 'available') return active.filter((row) => row.status === 'available')
        return active
      }, [active, filter])

      const runUpdate = useCallback(async (row) => {
        setBusy('update:' + row.name)
        setNotice(null)
        try {
          const result = await call({ action: 'update', name: row.name })
          const restart = Boolean(result && result.result && result.result.application === 'restart-required')
          setNotice({
            kind: 'good',
            text: t('updated', { name: row.name, version: result.to }) + (restart ? ' · ' + t('updateRestart') : ''),
          })
          await load()
        } catch (error) {
          setNotice({ kind: 'bad', text: row.name + '：' + error.message })
        } finally {
          setBusy('')
        }
      }, [call, load, t])

      const runInstall = useCallback(async (row) => {
        setBusy('install:' + row.name)
        setNotice(null)
        try {
          const result = await call({ action: 'install', id: row.id })
          const restart = result.application === 'restart-required' || result.application === 'applied'
          setNotice({
            kind: 'good',
            text: t('installedMsg', { name: row.name, version: result.version || row.version }) +
              (restart ? ' · ' + t('installRestart') : ''),
          })
          await load()
        } catch (error) {
          setNotice({ kind: 'bad', text: row.name + '：' + error.message })
        } finally {
          setBusy('')
        }
      }, [call, load, t])

      const runPublish = useCallback(async (row) => {
        setBusy('publish:' + row.name)
        setNotice(null)
        try {
          const result = await call({ action: 'publish', name: row.name, changelog, dir: sourceDir || undefined })
          const warnings = []
          if (result.dirty) warnings.push(t('dirty'))
          if (!result.pushed) warnings.push(t('unpushed'))
          setNotice({
            kind: warnings.length ? 'warn' : 'good',
            text: t('published', { name: row.name, version: result.version }) +
              (warnings.length ? '。' + t('publishedWarn', { reason: warnings.join('，') }) : ''),
          })
          setChangelog('')
          // 手填的目录已经记到这一行插件名下，清掉输入框，下一行继续直接点
          setSourceDir('')
          await load()
        } catch (error) {
          setNotice({ kind: 'bad', text: row.name + '：' + error.message })
        } finally {
          setBusy('')
        }
      }, [call, changelog, load, sourceDir, t])

      const copyGuide = useCallback(async () => {
        const link = (data && data.guide) || (hub || '') + '/api/upload-guide.md'
        const done = await copyText(link)
        setNotice({ kind: done ? 'good' : 'warn', text: t('guideCopied') + link })
      }, [data, hub, t])

      const copyBrief = useCallback(async (row) => {
        setBusy('brief:' + row.name)
        setNotice(null)
        try {
          const result = await call({ action: 'brief', name: row.name, dir: sourceDir || undefined })
          const done = await copyText(result.text)
          setNotice({ kind: done ? 'good' : 'warn', text: done ? t('briefCopied') : result.text })
        } catch (error) {
          setNotice({ kind: 'bad', text: row.name + '：' + error.message })
        } finally {
          setBusy('')
        }
      }, [call, sourceDir, t])


      const statusLabel = (status) => t('status' + cap(status)) || status
      const statusHint = (status) => t('hint' + cap(status)) || ''

      const renderRow = (row) => {
        const updating = busy === 'update:' + row.name
        const installing = busy === 'install:' + row.name
        const publishing = busy === 'publish:' + row.name
        const canUpdate = row.status === 'update'
        const canInstall = row.status === 'available' && Boolean(row.spec)
        const canPublish = Boolean(row.dir) && row.listed !== false && ['git', 'link', 'file'].includes(row.kind)
        const canBrief = Boolean(row.dir) && row.listed === false
        // 平台视图的行带的是「已装/平台」两套值，安装视图的行两者同源
        const haveVersion = row.installedVersion !== undefined ? row.installedVersion : row.version
        const haveCommit = row.installedCommit !== undefined ? row.installedCommit : row.commit
        // 没装过的平台条目没有安装形态，别渲染一个空字典键
        const kindLabel = row.kind === 'none' ? '' : (t('kind' + cap(row.kind)) || row.kind)
        return h('tr', { key: row.name, 'data-status': row.status },
          h('td', { className: 'pc-cell-plugin' },
            h('div', { className: 'pc-plugin-name' }, row.title || row.name),
            h('div', { className: 'pc-plugin-meta' },
              h('span', { className: 'pc-pkg' }, row.name),
              kindLabel
                ? h('span', { className: 'pc-dot' }, '·')
                : null,
              kindLabel ? h('span', null, kindLabel) : null,
            ),
          ),
          h('td', { className: 'pc-cell-version' },
            h('div', { className: 'pc-version' }, haveVersion || '—'),
            h(CommitCode, { value: haveCommit }),
          ),
          h('td', { className: 'pc-cell-version' },
            h('div', { className: 'pc-version pc-version-latest' }, row.latest || '—'),
            h(CommitCode, { value: row.latestCommit }),
          ),
          h('td', null, h(StatusBadge, { status: row.status, label: statusLabel(row.status), hint: statusHint(row.status) })),
          h('td', { className: 'pc-cell-actions' },
            canInstall
              ? h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn-primary',
                  disabled: Boolean(busy),
                  title: row.spec,
                  onClick: () => runInstall(row),
                }, installing ? ICON_REFRESH : ICON_DOWNLOAD, installing ? t('installing') : t('install'))
              : null,
            canUpdate
              ? h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn-primary',
                  disabled: Boolean(busy),
                  onClick: () => runUpdate(row),
                }, updating ? ICON_REFRESH : ICON_DOWN, updating ? t('updating') : t('update'))
              : null,

            canBrief
              ? h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn-quiet',
                  disabled: Boolean(busy),
                  title: t('publishHint'),
                  onClick: () => copyBrief(row),
                }, ICON_COPY, busy === 'brief:' + row.name ? t('loading') : t('copyBrief'))
              : null,
            canPublish
              ? h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn-quiet',
                  disabled: Boolean(busy),
                  title: t('publishHint'),
                  onClick: () => runPublish(row),
                }, publishing ? t('publishing') : t('publish'))
              : null,
          ),
        )
      }

      const chips = [
        { key: 'all', label: t('filterAll'), count: catalog.total },
        { key: 'available', label: t('filterAvailable'), count: catalog.available },
        { key: 'update', label: t('filterUpdate'), count: catalog.updatable },
      ]
      const tiles = [
        { value: catalog.updatable, label: t('statUpdate'), tone: 'accent' },
        { value: catalog.available, label: t('statAvailable'), tone: 'warn' },
        { value: catalog.installed, label: t('statTotal'), tone: 'good' },
        { value: catalog.total, label: t('statPlatform'), tone: 'plain' },
      ]
      const hubUrl = (data && data.hub) || hub || ''
      // 记住的发布源目录只是提示：输入框留空就按行里的插件各用各的记住值，
      // 填了才当成这一次的显式覆盖（填错会直接报错，不会悄悄发布别的目录）。
      const rememberedDir = (data && data.publishDir) || ''

      return h('div', { className: 'pc-page' },
        h('div', { className: 'pc-scroll' },
          h('div', { className: 'pc-inner' },
            h('header', { className: 'pc-head' },
              h('div', { className: 'pc-head-text' },
                h('div', { className: 'pc-eyebrow' }, t('eyebrow')),
                h('h1', { className: 'pc-title' }, t('title')),
                h('p', { className: 'pc-sub' }, t('subtitle')),
              ),
              h('div', { className: 'pc-head-actions' },
                h('button', {
                  type: 'button',
                  className: 'pc-btn',
                  disabled: !hubUrl,
                  title: hubUrl || '',
                  onClick: () => setFrame(true),
                }, ICON_HUB, t('openHub')),
                h('button', {
                  type: 'button',
                  className: 'pc-btn',
                  disabled: Boolean(busy),
                  onClick: () => load(),
                }, h('span', { className: busy === 'scan' ? 'pc-spin' : '' }, ICON_REFRESH),
                  busy === 'scan' ? t('loading') : t('refresh')),
              ),
            ),

            h('section', { className: 'pc-card' },
              h('div', { className: 'pc-card-head' },
                h('h2', { className: 'pc-card-title' }, t('hubLabel')),
                h('span', { className: 'pc-hint' }, t('hubHint')),
              ),
              h('div', { className: 'pc-hub' },
                h('input', {
                  className: 'pc-input',
                  type: 'text',
                  value: hub,
                  spellCheck: false,
                  placeholder: 'http://10.1.5.90:8710',
                  onChange: (event) => setHub(event.target.value),
                }),
                h('button', {
                  type: 'button',
                  className: 'pc-btn',
                  disabled: Boolean(busy),
                  onClick: () => load(hub),
                }, t('hubSave')),
              ),
              h('div', { className: 'pc-stats' },
                tiles.map((tile) => h(StatTile, { key: tile.label, value: tile.value, label: tile.label, tone: tile.tone })),
              ),
            ),

            h('section', { className: 'pc-card' },
              h('div', { className: 'pc-card-head' },
                h('h2', { className: 'pc-card-title' }, t('listTitlePlatform')),
                h('span', { className: 'pc-hint' }, t('platformHint', { total: catalog.total, available: catalog.available })),
                h('div', { className: 'pc-chips', role: 'group', 'aria-label': t('filterLabel') },
                  chips.map((chip) => h('button', {
                    key: chip.key,
                    type: 'button',
                    className: 'pc-chip',
                    'data-on': String(filter === chip.key),
                    'aria-pressed': filter === chip.key,
                    onClick: () => setFilter(chip.key),
                  }, chip.label, h('span', { className: 'pc-chip-count' }, String(chip.count)))),
                ),
              ),
              notice
                ? h('div', { className: 'pc-notice', 'data-kind': notice.kind, role: 'status' }, notice.text)
                : null,
              visible.length === 0
                ? h('div', { className: 'pc-empty' },
                    ICON_EMPTY,
                    h('div', null, busy === 'scan' ? t('loading') : (active.length ? t('noRows') : t('emptyPlatform'))),
                  )
                : h('div', { className: 'pc-table-wrap' },
                    h('table', { className: 'pc-table' },
                      h('thead', null,
                        h('tr', null,
                          h('th', null, t('colName')),
                          h('th', null, t('colVersion')),
                          h('th', null, t('colLatest')),
                          h('th', null, t('colStatus')),
                          h('th', { className: 'pc-cell-actions' }, t('colActions')),
                        ),
                      ),
                      h('tbody', null, visible.map(renderRow)),
                    ),
                  ),
            ),

            h('section', { className: 'pc-card' },
              h('div', { className: 'pc-card-head' },
                h('h2', { className: 'pc-card-title' }, t('publishTitle')),
                h('span', { className: 'pc-hint' }, t('publishHint')),
              ),
              h('div', { className: 'pc-field' },
                h('label', { className: 'pc-field-label', htmlFor: 'pc-source' }, t('sourceDirLabel')),
                h('input', {
                  id: 'pc-source',
                  className: 'pc-input pc-input-wide',
                  type: 'text',
                  spellCheck: false,
                  value: sourceDir,
                  placeholder: rememberedDir || t('sourceDirPlaceholder'),
                  onChange: (event) => setSourceDir(event.target.value),
                }),
                h('span', { className: 'pc-hint' }, rememberedDir
                  ? t('sourceDirRemembered', { dir: rememberedDir })
                  : t('sourceDirHint')),
              ),
              h('div', { className: 'pc-guide' },
                h('span', { className: 'pc-field-label' }, t('uploadGuide')),
                h('a', {
                  className: 'pc-guide-link',
                  href: (data && data.guide) || (hub || '') + '/api/upload-guide.md',
                  target: '_blank',
                  rel: 'noreferrer',
                }, (data && data.guide) || (hub || '') + '/api/upload-guide.md'),
                h('button', {
                  type: 'button',
                  className: 'pc-btn pc-btn-quiet',
                  onClick: () => copyGuide(),
                }, ICON_COPY, t('copyGuide')),
              ),
              h('div', { className: 'pc-field' },
                h('label', { className: 'pc-field-label', htmlFor: 'pc-changelog' }, t('changelog')),
                h('input', {
                  id: 'pc-changelog',
                  className: 'pc-input pc-input-wide',
                  type: 'text',
                  value: changelog,
                  placeholder: t('changelogPlaceholder'),
                  onChange: (event) => setChangelog(event.target.value),
                }),
              ),
            ),
          ),
        ),
        /* 平台站点直接开在面板里：同源限制只影响读 DOM，展示没有影响 */
        frame && hubUrl
          ? h('div', { className: 'pc-frame-overlay', role: 'dialog', 'aria-modal': 'true', onClick: () => setFrame(false) },
              h('div', { className: 'pc-frame', onClick: (event) => event.stopPropagation() },
                h('div', { className: 'pc-frame-bar' },
                  h('span', { className: 'pc-frame-title' }, t('openHubTitle')),
                  h('span', { className: 'pc-frame-url' }, hubUrl),
                  h('div', { className: 'pc-frame-bar-spacer' },
                    h('a', {
                      className: 'pc-btn pc-btn-quiet',
                      href: hubUrl,
                      target: '_blank',
                      rel: 'noreferrer',
                    }, t('openExternal')),
                    h('button', {
                      type: 'button',
                      className: 'pc-btn',
                      onClick: () => setFrame(false),
                    }, ICON_CLOSE, t('close')),
                  ),
                ),
                h('div', { className: 'pc-frame-body' },
                  h('iframe', { src: hubUrl, title: t('openHubTitle') }),
                ),
              ),
            )
          : null,
      )
    }

    const styles = `
/* ── canvas ─────────────────────────────────────────────────────────── */
.pc-page {
  --pc-accent: #0a84ff; --pc-accent-2: #5ac8fa; --pc-good: #34c759; --pc-warn: #ff9f0a;
  --pc-ink: var(--dsw-alias-label-primary); --pc-ink-2: var(--dsw-alias-label-secondary);
  --pc-ink-3: var(--dsw-alias-label-tertiary);
  --pc-hair: color-mix(in srgb, var(--dsw-alias-border-l1) 72%, transparent);
  --pc-ease: cubic-bezier(.22, 1, .36, 1);
  position: relative; box-sizing: border-box; height: 100%; min-height: 0;
  display: flex; flex-direction: column; color: var(--pc-ink);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
.pc-page::before {
  content: ''; position: absolute; inset: -12% -6% auto -6%; height: 460px; z-index: 0; pointer-events: none;
  background:
    radial-gradient(44% 62% at 16% 0%, color-mix(in srgb, var(--pc-accent) 13%, transparent), transparent 72%),
    radial-gradient(38% 58% at 84% 2%, color-mix(in srgb, var(--pc-accent-2) 15%, transparent), transparent 74%);
  filter: blur(8px);
}
.pc-scroll { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 34px 34px 96px; }
.pc-inner { max-width: 1060px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }

/* ── header ─────────────────────────────────────────────────────────── */
.pc-head { display: flex; align-items: flex-end; gap: 18px; padding: 0 2px 6px; animation: pc-rise .55s var(--pc-ease) both; }
.pc-head-text { min-width: 0; }
.pc-eyebrow { font-size: 10.5px; font-weight: 650; letter-spacing: .16em; text-transform: uppercase; color: var(--pc-ink-3); }
.pc-title { margin: 7px 0 0; font-size: 30px; line-height: 1.12; font-weight: 650; letter-spacing: -.022em; }
.pc-sub { margin: 10px 0 0; max-width: 620px; font-size: 13.5px; line-height: 1.68; color: var(--pc-ink-2); }
.pc-head-actions { margin-left: auto; display: flex; gap: 10px; align-items: center; flex: 0 0 auto; }

/* ── buttons ────────────────────────────────────────────────────────── */
.pc-btn {
  display: inline-flex; align-items: center; gap: 7px; font: inherit; font-size: 12.8px; font-weight: 550;
  line-height: 1; padding: 9px 15px; border-radius: 999px; cursor: pointer; white-space: nowrap;
  border: 1px solid var(--pc-hair); color: var(--pc-ink);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 82%, transparent);
  backdrop-filter: blur(12px) saturate(1.2);
  transition: transform .2s var(--pc-ease), background .2s, box-shadow .25s, opacity .2s;
}
.pc-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 97%, transparent); box-shadow: 0 8px 22px -10px rgba(0, 0, 0, .28); transform: translateY(-1px); }
.pc-btn:active:not(:disabled) { transform: scale(.965); }
.pc-btn:disabled { opacity: .45; cursor: default; }
.pc-btn:focus-visible { outline: 2px solid var(--pc-accent); outline-offset: 2px; }
.pc-btn svg { width: 13px; height: 13px; }
.pc-btn-primary {
  border-color: transparent; color: #fff;
  background: linear-gradient(180deg, #3d9dff, var(--pc-accent));
  box-shadow: 0 10px 24px -12px color-mix(in srgb, var(--pc-accent) 72%, transparent);
}
.pc-btn-primary:hover:not(:disabled) { background: linear-gradient(180deg, #4ea8ff, #0a78e8); box-shadow: 0 14px 28px -12px color-mix(in srgb, var(--pc-accent) 80%, transparent); }
.pc-btn-quiet { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent); color: var(--pc-ink-2); }
.pc-btn-quiet:hover:not(:disabled) { color: var(--pc-ink); }
.pc-spin { display: inline-flex; animation: pc-spin 1s linear infinite; }

/* ── cards ──────────────────────────────────────────────────────────── */
.pc-card {
  position: relative; padding: 20px 22px; border-radius: 20px; border: 1px solid var(--pc-hair);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent);
  backdrop-filter: blur(18px) saturate(1.3);
  box-shadow: 0 1px 2px rgba(0, 0, 0, .03), 0 16px 40px -26px rgba(0, 0, 0, .28);
  animation: pc-rise .6s var(--pc-ease) both;
}
.pc-card:nth-of-type(1) { animation-delay: .04s; }
.pc-card:nth-of-type(2) { animation-delay: .09s; }
.pc-card:nth-of-type(3) { animation-delay: .14s; }
.pc-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.pc-card-title { margin: 0; font-size: 14.5px; font-weight: 620; letter-spacing: -.01em; }
.pc-hint { font-size: 12.2px; line-height: 1.6; color: var(--pc-ink-3); }

/* ── hub row + stats ────────────────────────────────────────────────── */
.pc-hub { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pc-input {
  box-sizing: border-box; min-width: 0; flex: 1 1 280px; max-width: 420px;
  padding: 9px 14px; border-radius: 12px; font: inherit; font-size: 13.2px;
  color: var(--pc-ink); border: 1px solid var(--pc-hair);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 78%, transparent);
  transition: border-color .2s, box-shadow .2s, background .2s;
}
.pc-input:hover { border-color: color-mix(in srgb, var(--pc-accent) 38%, var(--pc-hair)); }
.pc-input:focus { outline: none; border-color: color-mix(in srgb, var(--pc-accent) 65%, transparent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--pc-accent) 15%, transparent); background: var(--dsw-alias-bg-layer-1); }
.pc-input-wide { flex: 1 1 auto; max-width: none; }
.pc-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
.pc-stat {
  padding: 12px 14px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--pc-hair) 86%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 48%, transparent);
}
.pc-stat-num { font-size: 21px; font-weight: 640; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.pc-stat-label { margin-top: 2px; font-size: 11.6px; color: var(--pc-ink-3); }
.pc-stat[data-tone="accent"] .pc-stat-num { color: var(--pc-accent); }
.pc-stat[data-tone="good"] .pc-stat-num { color: var(--pc-good); }
.pc-stat[data-tone="warn"] .pc-stat-num { color: var(--pc-warn); }

/* ── view switch ────────────────────────────────────────────────────── */
.pc-seg {
  display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px;
  border: 1px solid var(--pc-hair);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent);
}
.pc-seg-item {
  font: inherit; font-size: 12.4px; font-weight: 550; line-height: 1; padding: 7px 13px;
  border: 0; border-radius: 999px; background: transparent; color: var(--pc-ink-2); cursor: pointer;
  transition: background .2s, color .2s, box-shadow .2s;
}
.pc-seg-item:hover { color: var(--pc-ink); }
.pc-seg-item[data-on="true"] {
  background: var(--dsw-alias-bg-layer-1); color: var(--pc-ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .12);
}
.pc-seg-item:focus-visible { outline: 2px solid var(--pc-accent); outline-offset: 1px; }

/* ── chips ──────────────────────────────────────────────────────────── */
.pc-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-left: auto; }
.pc-chip {
  display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 12.2px; font-weight: 550; line-height: 1.5; padding: 6px 11px; border-radius: 999px; cursor: pointer;
  color: var(--pc-ink-2); border: 1px solid color-mix(in srgb, var(--pc-hair) 90%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);
  transition: background .2s, color .2s, border-color .2s, transform .18s var(--pc-ease);
}
.pc-chip:hover { color: var(--pc-ink); border-color: color-mix(in srgb, var(--pc-accent) 40%, var(--pc-hair)); }
.pc-chip:active { transform: scale(.96); }
.pc-chip:focus-visible { outline: 2px solid var(--pc-accent); outline-offset: 1px; }
.pc-chip[data-on="true"] {
  border-color: transparent; color: color-mix(in srgb, var(--pc-accent) 78%, var(--pc-ink));
  background: color-mix(in srgb, var(--pc-accent) 14%, transparent);
}
.pc-chip-count { font-size: 10.6px; font-variant-numeric: tabular-nums; opacity: .72; }

/* ── notice ─────────────────────────────────────────────────────────── */
.pc-notice {
  margin-bottom: 14px; padding: 10px 14px; border-radius: 12px; font-size: 12.6px; line-height: 1.6;
  border: 1px solid transparent;
  background: color-mix(in srgb, var(--pc-accent) 10%, transparent); color: color-mix(in srgb, var(--pc-accent) 70%, var(--pc-ink));
}
.pc-notice[data-kind="warn"] { background: color-mix(in srgb, var(--pc-warn) 15%, transparent); color: color-mix(in srgb, var(--pc-warn) 55%, var(--pc-ink)); }
.pc-notice[data-kind="bad"] { background: color-mix(in srgb, #ff3b30 12%, transparent); color: color-mix(in srgb, #d70015 78%, var(--pc-ink)); }

/* ── table ──────────────────────────────────────────────────────────── */
.pc-table-wrap {
  border-radius: 16px; border: 1px solid var(--pc-hair); overflow-x: auto;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 55%, transparent);
}
.pc-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.8px; }
.pc-table th {
  text-align: left; font-size: 10.5px; font-weight: 620; letter-spacing: .085em; text-transform: uppercase; color: var(--pc-ink-3);
  padding: 11px 14px; white-space: nowrap; border-bottom: 1px solid var(--pc-hair);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent);
}
.pc-table td { padding: 12px 14px; vertical-align: middle; border-bottom: 1px solid color-mix(in srgb, var(--pc-hair) 58%, transparent); transition: background .22s var(--pc-ease); }
.pc-table tbody tr:last-child td { border-bottom: 0; }
.pc-table tbody tr:hover td { background: color-mix(in srgb, var(--pc-accent) 5%, transparent); }
.pc-cell-plugin { min-width: 220px; }
.pc-plugin-name { font-weight: 550; color: var(--pc-ink); }
.pc-plugin-meta { display: flex; align-items: center; gap: 5px; margin-top: 3px; font-size: 10.8px; color: var(--pc-ink-3); }
.pc-pkg { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.pc-dot { opacity: .6; }
.pc-cell-version { white-space: nowrap; }
.pc-version { font-variant-numeric: tabular-nums; }
.pc-version-latest { color: var(--pc-ink-2); }
.pc-commit { margin-top: 3px; display: block; font-size: 10.8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--pc-ink-3); }
.pc-dash { font-size: 11px; color: var(--pc-ink-3); }
.pc-badge {
  display: inline-flex; align-items: center; padding: 2.5px 9px; border-radius: 999px; font-size: 10.6px; font-weight: 550; line-height: 1.55;
  border: 1px solid color-mix(in srgb, var(--pc-hair) 80%, transparent); color: var(--pc-ink-2);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 65%, transparent);
  white-space: nowrap;
}
.pc-badge[data-status="update"] { border-color: transparent; background: color-mix(in srgb, var(--pc-accent) 14%, transparent); color: color-mix(in srgb, var(--pc-accent) 72%, var(--pc-ink)); }
.pc-badge[data-status="current"] { border-color: transparent; background: color-mix(in srgb, var(--pc-good) 16%, transparent); color: color-mix(in srgb, var(--pc-good) 62%, var(--pc-ink)); }
.pc-badge[data-status="available"] { border-color: transparent; background: color-mix(in srgb, var(--pc-accent) 16%, transparent); color: color-mix(in srgb, var(--pc-accent) 78%, var(--pc-ink)); }
.pc-badge[data-status="skill"] { border-color: transparent; background: color-mix(in srgb, #7a5af8 15%, transparent); color: color-mix(in srgb, #7a5af8 66%, var(--pc-ink)); }
.pc-badge[data-status="manual"] { border-color: transparent; background: color-mix(in srgb, var(--pc-warn) 18%, transparent); color: color-mix(in srgb, var(--pc-warn) 58%, var(--pc-ink)); }
.pc-cell-actions, .pc-table th.pc-cell-actions { text-align: right; white-space: nowrap; }
.pc-cell-actions .pc-btn { margin-left: 6px; padding: 7px 12px; font-size: 12.2px; }
.pc-cell-actions .pc-btn:first-child { margin-left: 0; }

/* ── empty / publish ────────────────────────────────────────────────── */
.pc-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 46px 18px; color: var(--pc-ink-3); font-size: 13px; }
.pc-empty svg { width: 44px; height: 44px; opacity: .45; }
.pc-guide { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.pc-guide-link {
  font-size: 12.4px; color: var(--pc-accent); text-decoration: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  border-bottom: 1px dashed color-mix(in srgb, var(--pc-accent) 45%, transparent);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 520px;
}
.pc-guide-link:hover { border-bottom-style: solid; }
.pc-field { display: flex; flex-direction: column; gap: 7px; }
.pc-field-label { font-size: 12.2px; color: var(--pc-ink-2); }

/* ── hub frame ──────────────────────────────────────────────────────── */
.pc-frame-overlay {
  position: fixed; inset: 0; z-index: 60; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  padding: 22px; background: color-mix(in srgb, #000 44%, transparent); backdrop-filter: blur(3px);
  animation: pc-fade .2s var(--pc-ease) both;
}
.pc-frame {
  box-sizing: border-box; display: flex; flex-direction: column; width: min(1180px, 100%); height: 100%; max-height: 100%;
  border-radius: 18px; overflow: hidden; border: 1px solid var(--pc-hair);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 40px 90px -40px rgba(0, 0, 0, .55);
}
.pc-frame-bar {
  display: flex; align-items: center; gap: 10px; flex: 0 0 auto;
  padding: 10px 14px; border-bottom: 1px solid var(--pc-hair);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent);
}
.pc-frame-title { font-size: 12.6px; font-weight: 600; }
.pc-frame-url {
  font-size: 11.4px; color: var(--pc-ink-3); font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 46vw;
}
.pc-frame-bar-spacer { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.pc-frame-bar .pc-btn { padding: 7px 13px; font-size: 12.2px; text-decoration: none; }
.pc-frame-body { flex: 1 1 auto; min-height: 0; background: var(--dsw-alias-bg-base); }
.pc-frame-body iframe { display: block; width: 100%; height: 100%; border: 0; background: #fff; }

@keyframes pc-fade { from { opacity: 0; } to { opacity: 1; } }

@keyframes pc-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes pc-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .pc-head, .pc-card { animation: none; }
  .pc-btn { transition: none; }
}
@media (max-width: 720px) {
  .pc-scroll { padding: 22px 16px 72px; }
  .pc-title { font-size: 24px; }
  .pc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`

    /** Sidebar entry: the package icon at the size the shell asks for. */
    function PanelIcon({ size }) {
      const edge = typeof size === 'number' && size > 0 ? size : 18
      return h('img', {
        src: APP_ICON, width: edge, height: edge, alt: '', draggable: false, 'aria-hidden': 'true',
        style: { display: 'block', width: edge + 'px', height: edge + 'px', borderRadius: '26%', objectFit: 'cover' },
      })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'plugin-center: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = PANEL_ID
          style.textContent = styles
          document.head.append(style)
          return () => style.remove()
        }, 'plugin-center: styles')
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, CenterPanel))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 62,
          label: () => t('panel'),
          locale: NS,
        }, PanelIcon))
      },
    }
  },
})