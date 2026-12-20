// Local, offline helpers for the educational terminal. No action touches the host.
(() => {
  'use strict';
  const A = globalThis.LA, C = A.commands;
  // Browser bundle of hash.js 1.1.7 SHA-256, with inherits and minimalistic-assert.
  // Linked module names are local. Includes all original notices.
  /*


This software is licensed under the MIT License.

Copyright Fedor Indutny, 2014.

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
USE OR OTHER DEALINGS IN THE SOFTWARE.
The ISC License

Copyright (c) Isaac Z. Schlueter

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
Copyright 2015 Calvin Metcalf

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE
OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
  */
  const SHA256 = (() => {
    const modules = Object.create(null);
    const define = (name, factory) => {
      const mod = {exports:{}};
      factory(mod,mod.exports,dep=>modules[dep]);
      modules[name]=mod.exports;
    };
    define('minimalistic-assert',function(module,exports,require){
module.exports = assert;

function assert(val, msg) {
  if (!val)
    throw new Error(msg || 'Assertion failed');
}

assert.equal = function assertEqual(l, r, msg) {
  if (l != r)
    throw new Error(msg || ('Assertion failed: ' + l + ' != ' + r));
};
    });
    define('inherits',function(module,exports,require){
if (typeof Object.create === 'function') {
  // implementation from standard node.js 'util' module
  module.exports = function inherits(ctor, superCtor) {
    if (superCtor) {
      ctor.super_ = superCtor
      ctor.prototype = Object.create(superCtor.prototype, {
        constructor: {
          value: ctor,
          enumerable: false,
          writable: true,
          configurable: true
        }
      })
    }
  };
} else {
  // old school shim for old browsers
  module.exports = function inherits(ctor, superCtor) {
    if (superCtor) {
      ctor.super_ = superCtor
      var TempCtor = function () {}
      TempCtor.prototype = superCtor.prototype
      ctor.prototype = new TempCtor()
      ctor.prototype.constructor = ctor
    }
  }
}
    });
    define('utils',function(module,exports,require){
'use strict';

var assert = require('minimalistic-assert');
var inherits = require('inherits');

exports.inherits = inherits;

function isSurrogatePair(msg, i) {
  if ((msg.charCodeAt(i) & 0xFC00) !== 0xD800) {
    return false;
  }
  if (i < 0 || i + 1 >= msg.length) {
    return false;
  }
  return (msg.charCodeAt(i + 1) & 0xFC00) === 0xDC00;
}

function toArray(msg, enc) {
  if (Array.isArray(msg))
    return msg.slice();
  if (!msg)
    return [];
  var res = [];
  if (typeof msg === 'string') {
    if (!enc) {
      // Inspired by stringToUtf8ByteArray() in closure-library by Google
      // https://github.com/google/closure-library/blob/8598d87242af59aac233270742c8984e2b2bdbe0/closure/goog/crypt/crypt.js#L117-L143
      // Apache License 2.0
      // https://github.com/google/closure-library/blob/master/LICENSE
      var p = 0;
      for (var i = 0; i < msg.length; i++) {
        var c = msg.charCodeAt(i);
        if (c < 128) {
          res[p++] = c;
        } else if (c < 2048) {
          res[p++] = (c >> 6) | 192;
          res[p++] = (c & 63) | 128;
        } else if (isSurrogatePair(msg, i)) {
          c = 0x10000 + ((c & 0x03FF) << 10) + (msg.charCodeAt(++i) & 0x03FF);
          res[p++] = (c >> 18) | 240;
          res[p++] = ((c >> 12) & 63) | 128;
          res[p++] = ((c >> 6) & 63) | 128;
          res[p++] = (c & 63) | 128;
        } else {
          res[p++] = (c >> 12) | 224;
          res[p++] = ((c >> 6) & 63) | 128;
          res[p++] = (c & 63) | 128;
        }
      }
    } else if (enc === 'hex') {
      msg = msg.replace(/[^a-z0-9]+/ig, '');
      if (msg.length % 2 !== 0)
        msg = '0' + msg;
      for (i = 0; i < msg.length; i += 2)
        res.push(parseInt(msg[i] + msg[i + 1], 16));
    }
  } else {
    for (i = 0; i < msg.length; i++)
      res[i] = msg[i] | 0;
  }
  return res;
}
exports.toArray = toArray;

function toHex(msg) {
  var res = '';
  for (var i = 0; i < msg.length; i++)
    res += zero2(msg[i].toString(16));
  return res;
}
exports.toHex = toHex;

function htonl(w) {
  var res = (w >>> 24) |
            ((w >>> 8) & 0xff00) |
            ((w << 8) & 0xff0000) |
            ((w & 0xff) << 24);
  return res >>> 0;
}
exports.htonl = htonl;

function toHex32(msg, endian) {
  var res = '';
  for (var i = 0; i < msg.length; i++) {
    var w = msg[i];
    if (endian === 'little')
      w = htonl(w);
    res += zero8(w.toString(16));
  }
  return res;
}
exports.toHex32 = toHex32;

function zero2(word) {
  if (word.length === 1)
    return '0' + word;
  else
    return word;
}
exports.zero2 = zero2;

function zero8(word) {
  if (word.length === 7)
    return '0' + word;
  else if (word.length === 6)
    return '00' + word;
  else if (word.length === 5)
    return '000' + word;
  else if (word.length === 4)
    return '0000' + word;
  else if (word.length === 3)
    return '00000' + word;
  else if (word.length === 2)
    return '000000' + word;
  else if (word.length === 1)
    return '0000000' + word;
  else
    return word;
}
exports.zero8 = zero8;

function join32(msg, start, end, endian) {
  var len = end - start;
  assert(len % 4 === 0);
  var res = new Array(len / 4);
  for (var i = 0, k = start; i < res.length; i++, k += 4) {
    var w;
    if (endian === 'big')
      w = (msg[k] << 24) | (msg[k + 1] << 16) | (msg[k + 2] << 8) | msg[k + 3];
    else
      w = (msg[k + 3] << 24) | (msg[k + 2] << 16) | (msg[k + 1] << 8) | msg[k];
    res[i] = w >>> 0;
  }
  return res;
}
exports.join32 = join32;

function split32(msg, endian) {
  var res = new Array(msg.length * 4);
  for (var i = 0, k = 0; i < msg.length; i++, k += 4) {
    var m = msg[i];
    if (endian === 'big') {
      res[k] = m >>> 24;
      res[k + 1] = (m >>> 16) & 0xff;
      res[k + 2] = (m >>> 8) & 0xff;
      res[k + 3] = m & 0xff;
    } else {
      res[k + 3] = m >>> 24;
      res[k + 2] = (m >>> 16) & 0xff;
      res[k + 1] = (m >>> 8) & 0xff;
      res[k] = m & 0xff;
    }
  }
  return res;
}
exports.split32 = split32;

function rotr32(w, b) {
  return (w >>> b) | (w << (32 - b));
}
exports.rotr32 = rotr32;

function rotl32(w, b) {
  return (w << b) | (w >>> (32 - b));
}
exports.rotl32 = rotl32;

function sum32(a, b) {
  return (a + b) >>> 0;
}
exports.sum32 = sum32;

function sum32_3(a, b, c) {
  return (a + b + c) >>> 0;
}
exports.sum32_3 = sum32_3;

function sum32_4(a, b, c, d) {
  return (a + b + c + d) >>> 0;
}
exports.sum32_4 = sum32_4;

function sum32_5(a, b, c, d, e) {
  return (a + b + c + d + e) >>> 0;
}
exports.sum32_5 = sum32_5;

function sum64(buf, pos, ah, al) {
  var bh = buf[pos];
  var bl = buf[pos + 1];

  var lo = (al + bl) >>> 0;
  var hi = (lo < al ? 1 : 0) + ah + bh;
  buf[pos] = hi >>> 0;
  buf[pos + 1] = lo;
}
exports.sum64 = sum64;

function sum64_hi(ah, al, bh, bl) {
  var lo = (al + bl) >>> 0;
  var hi = (lo < al ? 1 : 0) + ah + bh;
  return hi >>> 0;
}
exports.sum64_hi = sum64_hi;

function sum64_lo(ah, al, bh, bl) {
  var lo = al + bl;
  return lo >>> 0;
}
exports.sum64_lo = sum64_lo;

function sum64_4_hi(ah, al, bh, bl, ch, cl, dh, dl) {
  var carry = 0;
  var lo = al;
  lo = (lo + bl) >>> 0;
  carry += lo < al ? 1 : 0;
  lo = (lo + cl) >>> 0;
  carry += lo < cl ? 1 : 0;
  lo = (lo + dl) >>> 0;
  carry += lo < dl ? 1 : 0;

  var hi = ah + bh + ch + dh + carry;
  return hi >>> 0;
}
exports.sum64_4_hi = sum64_4_hi;

function sum64_4_lo(ah, al, bh, bl, ch, cl, dh, dl) {
  var lo = al + bl + cl + dl;
  return lo >>> 0;
}
exports.sum64_4_lo = sum64_4_lo;

function sum64_5_hi(ah, al, bh, bl, ch, cl, dh, dl, eh, el) {
  var carry = 0;
  var lo = al;
  lo = (lo + bl) >>> 0;
  carry += lo < al ? 1 : 0;
  lo = (lo + cl) >>> 0;
  carry += lo < cl ? 1 : 0;
  lo = (lo + dl) >>> 0;
  carry += lo < dl ? 1 : 0;
  lo = (lo + el) >>> 0;
  carry += lo < el ? 1 : 0;

  var hi = ah + bh + ch + dh + eh + carry;
  return hi >>> 0;
}
exports.sum64_5_hi = sum64_5_hi;

function sum64_5_lo(ah, al, bh, bl, ch, cl, dh, dl, eh, el) {
  var lo = al + bl + cl + dl + el;

  return lo >>> 0;
}
exports.sum64_5_lo = sum64_5_lo;

function rotr64_hi(ah, al, num) {
  var r = (al << (32 - num)) | (ah >>> num);
  return r >>> 0;
}
exports.rotr64_hi = rotr64_hi;

function rotr64_lo(ah, al, num) {
  var r = (ah << (32 - num)) | (al >>> num);
  return r >>> 0;
}
exports.rotr64_lo = rotr64_lo;

function shr64_hi(ah, al, num) {
  return ah >>> num;
}
exports.shr64_hi = shr64_hi;

function shr64_lo(ah, al, num) {
  var r = (ah << (32 - num)) | (al >>> num);
  return r >>> 0;
}
exports.shr64_lo = shr64_lo;
    });
    define('common',function(module,exports,require){
'use strict';

var utils = require('utils');
var assert = require('minimalistic-assert');

function BlockHash() {
  this.pending = null;
  this.pendingTotal = 0;
  this.blockSize = this.constructor.blockSize;
  this.outSize = this.constructor.outSize;
  this.hmacStrength = this.constructor.hmacStrength;
  this.padLength = this.constructor.padLength / 8;
  this.endian = 'big';

  this._delta8 = this.blockSize / 8;
  this._delta32 = this.blockSize / 32;
}
exports.BlockHash = BlockHash;

BlockHash.prototype.update = function update(msg, enc) {
  // Convert message to array, pad it, and join into 32bit blocks
  msg = utils.toArray(msg, enc);
  if (!this.pending)
    this.pending = msg;
  else
    this.pending = this.pending.concat(msg);
  this.pendingTotal += msg.length;

  // Enough data, try updating
  if (this.pending.length >= this._delta8) {
    msg = this.pending;

    // Process pending data in blocks
    var r = msg.length % this._delta8;
    this.pending = msg.slice(msg.length - r, msg.length);
    if (this.pending.length === 0)
      this.pending = null;

    msg = utils.join32(msg, 0, msg.length - r, this.endian);
    for (var i = 0; i < msg.length; i += this._delta32)
      this._update(msg, i, i + this._delta32);
  }

  return this;
};

BlockHash.prototype.digest = function digest(enc) {
  this.update(this._pad());
  assert(this.pending === null);

  return this._digest(enc);
};

BlockHash.prototype._pad = function pad() {
  var len = this.pendingTotal;
  var bytes = this._delta8;
  var k = bytes - ((len + this.padLength) % bytes);
  var res = new Array(k + this.padLength);
  res[0] = 0x80;
  for (var i = 1; i < k; i++)
    res[i] = 0;

  // Append length
  len <<= 3;
  if (this.endian === 'big') {
    for (var t = 8; t < this.padLength; t++)
      res[i++] = 0;

    res[i++] = 0;
    res[i++] = 0;
    res[i++] = 0;
    res[i++] = 0;
    res[i++] = (len >>> 24) & 0xff;
    res[i++] = (len >>> 16) & 0xff;
    res[i++] = (len >>> 8) & 0xff;
    res[i++] = len & 0xff;
  } else {
    res[i++] = len & 0xff;
    res[i++] = (len >>> 8) & 0xff;
    res[i++] = (len >>> 16) & 0xff;
    res[i++] = (len >>> 24) & 0xff;
    res[i++] = 0;
    res[i++] = 0;
    res[i++] = 0;
    res[i++] = 0;

    for (t = 8; t < this.padLength; t++)
      res[i++] = 0;
  }

  return res;
};
    });
    define('shaCommon',function(module,exports,require){
'use strict';

var utils = require('utils');
var rotr32 = utils.rotr32;

function ft_1(s, x, y, z) {
  if (s === 0)
    return ch32(x, y, z);
  if (s === 1 || s === 3)
    return p32(x, y, z);
  if (s === 2)
    return maj32(x, y, z);
}
exports.ft_1 = ft_1;

function ch32(x, y, z) {
  return (x & y) ^ ((~x) & z);
}
exports.ch32 = ch32;

function maj32(x, y, z) {
  return (x & y) ^ (x & z) ^ (y & z);
}
exports.maj32 = maj32;

function p32(x, y, z) {
  return x ^ y ^ z;
}
exports.p32 = p32;

function s0_256(x) {
  return rotr32(x, 2) ^ rotr32(x, 13) ^ rotr32(x, 22);
}
exports.s0_256 = s0_256;

function s1_256(x) {
  return rotr32(x, 6) ^ rotr32(x, 11) ^ rotr32(x, 25);
}
exports.s1_256 = s1_256;

function g0_256(x) {
  return rotr32(x, 7) ^ rotr32(x, 18) ^ (x >>> 3);
}
exports.g0_256 = g0_256;

function g1_256(x) {
  return rotr32(x, 17) ^ rotr32(x, 19) ^ (x >>> 10);
}
exports.g1_256 = g1_256;
    });
    define('sha256',function(module,exports,require){
'use strict';

var utils = require('utils');
var common = require('common');
var shaCommon = require('shaCommon');
var assert = require('minimalistic-assert');

var sum32 = utils.sum32;
var sum32_4 = utils.sum32_4;
var sum32_5 = utils.sum32_5;
var ch32 = shaCommon.ch32;
var maj32 = shaCommon.maj32;
var s0_256 = shaCommon.s0_256;
var s1_256 = shaCommon.s1_256;
var g0_256 = shaCommon.g0_256;
var g1_256 = shaCommon.g1_256;

var BlockHash = common.BlockHash;

var sha256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function SHA256() {
  if (!(this instanceof SHA256))
    return new SHA256();

  BlockHash.call(this);
  this.h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  this.k = sha256_K;
  this.W = new Array(64);
}
utils.inherits(SHA256, BlockHash);
module.exports = SHA256;

SHA256.blockSize = 512;
SHA256.outSize = 256;
SHA256.hmacStrength = 192;
SHA256.padLength = 64;

SHA256.prototype._update = function _update(msg, start) {
  var W = this.W;

  for (var i = 0; i < 16; i++)
    W[i] = msg[start + i];
  for (; i < W.length; i++)
    W[i] = sum32_4(g1_256(W[i - 2]), W[i - 7], g0_256(W[i - 15]), W[i - 16]);

  var a = this.h[0];
  var b = this.h[1];
  var c = this.h[2];
  var d = this.h[3];
  var e = this.h[4];
  var f = this.h[5];
  var g = this.h[6];
  var h = this.h[7];

  assert(this.k.length === W.length);
  for (i = 0; i < W.length; i++) {
    var T1 = sum32_5(h, s1_256(e), ch32(e, f, g), this.k[i], W[i]);
    var T2 = sum32(s0_256(a), maj32(a, b, c));
    h = g;
    g = f;
    f = e;
    e = sum32(d, T1);
    d = c;
    c = b;
    b = a;
    a = sum32(T1, T2);
  }

  this.h[0] = sum32(this.h[0], a);
  this.h[1] = sum32(this.h[1], b);
  this.h[2] = sum32(this.h[2], c);
  this.h[3] = sum32(this.h[3], d);
  this.h[4] = sum32(this.h[4], e);
  this.h[5] = sum32(this.h[5], f);
  this.h[6] = sum32(this.h[6], g);
  this.h[7] = sum32(this.h[7], h);
};

SHA256.prototype._digest = function digest(enc) {
  if (enc === 'hex')
    return utils.toHex32(this.h, 'big');
  else
    return utils.split32(this.h, 'big');
};
    });
    return modules.sha256;
  })();
  // Only for the integrity exercise. Use the same UTF-8 bytes as Ubuntu.
  A.sha256 = text => SHA256().update(new TextEncoder().encode(text)).digest('hex');
  const fail = msg => {throw new Error(msg)};
  const root = user => {if(user!=='root') fail('Permission denied. Ova radnja zahtijeva sudo.')};
  const known = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);

  C.sha256sum = ({s,args,user,input}) => {
    const read = path => A.read(s,path,user);
    const digest = path => A.sha256(read(path));
    if(!args.length) return A.sha256(input||'')+'  -\n';
    if(args[0]==='-c'||args[0]==='--check'){
      if(args.length!==2) fail('sha256sum -c POPIS');
      const list=read(args[1]).split('\n').filter(l=>l.trim()&&!l.startsWith('#'));
      if(!list.length||list.length>64) fail('Popis za provjeru mora sadržavati 1 do 64 zapisa.');
      const results=[];
      let out='', bytes=0;
      for(const line of list){
        const m=line.match(/^([0-9a-f]{64}) [ *](.+)$/i);
        if(!m) fail('sha256sum: neispravan zapis u popisu.');
        const path=m[2];
        let value, ok=false, reason='FAILED';
        try {value=read(path)} catch {reason='FAILED open or read'}
        if(value!==undefined) {
          bytes+=value.length;
          if(bytes>524288) fail('Popis premašuje veličinu školskog modela.');
          ok=A.sha256(value)===m[1].toLowerCase();
        }
        results.push({path:A.path(s,path),ok,unreadable:value===undefined});
        out+=path+': '+(ok?'OK':reason)+'\n';
      }
      return {out,code:results.every(item=>item.ok)?0:1,results};
    }
    if(args.length>64 || args.some(p=>p.startsWith('-'))) fail('sha256sum DATOTEKA …  ili  sha256sum -c POPIS');
    return args.map(path=>digest(path)+'  '+path+'\n').join('');
  };

  // GnuPG is represented by one immutable training pair, never by real keys.
  // This cannot encrypt user data and never takes a real password.
  const plain='Radionica je u petak.\n';
  const packet='[SIMULACIJA GnuPG · školski primjer 1 · bez kriptografske zaštite]\n';
  C.gpg = ({s,args,user}) => {
    const msg='[Simulacija GnuPG-a] Samo školski primjer. Bez stvarnog šifriranja. Ne unosi lozinke.\n';
    const a=args.slice();
    if(a[0]==='--version'&&a.length===1)return msg;
    let target;
    if(['-o','--output'].includes(a[0])) {a.shift();target=a.shift();if(!target||target.startsWith('-'))fail(msg)}
    const action=a.shift();
    const path=a.shift();
    if(a.length||!path||path.startsWith('-'))fail(msg+'Podržano je gpg -c DATOTEKA i gpg -o POVRAT -d DATOTEKA.gpg');
    const encrypt=['--symmetric','-c'].includes(action);
    if(!encrypt&&!['--decrypt','-d'].includes(action))fail(msg+'Upotrijebi -c za šifriranje ili -d za dešifriranje primjera.');
    if(A.read(s,path,user)!==(encrypt?plain:packet)) fail(msg+'Podržan je samo pripremljeni sadržaj vježbe SIS06.');
    if(!encrypt&&!target)return msg+plain;
    target=target||path+'.gpg';
    if(s.fs[A.path(s,target)])fail('gpg: odredište postoji. Odaberi drugo ime.');
    A.write(s,target,encrypt?packet:plain,false,user);
    s.fs[A.path(s,target)].mode=0o600;
    return msg+'Spremljeno u '+target+'\n';
  };

  // Synthetic, deterministic journal. User messages never cause system events.
  const priorities=['emerg','alert','crit','err','warning','notice','info','debug'];
  A.logEvent=(s,tag,message,priority=6,user='root')=>{
    const j=s.journal;
    if(j.length>=100)j.shift();
    const seq=1+(j.at(-1)?.seq||0);
    j.push({seq,tag,message,priority,user});
  };
  A.init.push(s=>{
    s.journal=[];
    A.logEvent(s,'systemd','Started cron.service.');
    A.logEvent(s,'disk','Malo slobodnog prostora na testnom disku.',4);
    s.ufw={active:false,policy:'deny',rules:[]};
    if(s.services&&!s.services.apache2)s.services.apache2={active:false,enabled:false,pid:221};
    if(s.packages) for(const name of ['apache2','ufw','curl','gnupg','iproute2'])if(!s.packages.includes(name))s.packages.push(name);
  });
  C.logger = ({s,user,args,input})=>{
    const a=args.slice();
    let tag=user, priority=5;
    while(a.length&&a[0].startsWith('-')){
      const arg=a.shift();
      if(arg==='-t')tag=a.shift();
      else if(arg==='-p')priority=priorities.indexOf(a.shift()?.replace(/^user\./,''));
      else fail('logger [-t OZNAKA] [-p warning] PORUKA');
    }
    const message=a.join(' ')||input?.trim();
    if(!tag||!/^[-_a-zA-Z0-9.]{1,32}$/.test(tag)||priority<0||!message||message.length>240||/[\r\n]/.test(message))
      fail('logger: navedi kratku oznaku i poruku od jednog retka. Prioritet može biti npr. warning ili info.');
    A.logEvent(s,tag,message,priority,user);
    return '';
  };
  C.journalctl=({s,args})=>{
    const a=args.slice();
    let tag,limit=100,level=7;
    while(a.length){
      const arg=a.shift();
      if(arg==='--no-pager'||arg==='-b')continue;
      if(arg==='-t'){tag=a.shift();if(!tag)fail('journalctl: -t traži oznaku.')}
      else if(arg==='-n'){limit=Number(a.shift());if(!Number.isInteger(limit)||limit<1||limit>100)fail('journalctl: navedi 1 do 100 redaka.')}
      else if(arg==='-p'){
        const p=a.shift();
        level=/^[0-7]$/.test(p)?Number(p):priorities.indexOf(p);
        if(level<0)fail('journalctl: odaberi prioritet, npr. warning ili info.');
      }else fail('journalctl [-b] [-t OZNAKA] [-p PRIORITET] [-n BROJ] [--no-pager]');
    }
    const found=s.journal.filter(e=>(!tag||tag===e.tag)&&e.priority<=level).slice(-limit);
    const stamp=n=>String(n).padStart(2,'0');
    return found.map(e=>'09:'+stamp(Math.floor(e.seq/60)%60)+':'+stamp(e.seq%60)+' ubuntu '+e.tag+'['+(300+e.seq)+']: '+e.message+'\n').join('') || '-- No entries --\n';
  };

  // The simulator only models listening TCP services on a single virtual host.
  const ports={ssh:22,apache2:80,smbd:445};
  C.ss=({s,args,user})=>{
    if(args.some(a=>!/^-[ltnpuH]+$/.test(a)))fail('ss -ltn ili ss -ltnp');
    const flags=args.join('');
    if(!flags.includes('l'))fail('U modelu upotrijebi ss -ltn za prikaz TCP servisa koji slušaju.');
    const processes=flags.includes('p');
    const header=flags.includes('H')?'':'State   Recv-Q Send-Q Local Address:Port   Peer Address:Port'+(processes?' Process':'')+'\n';
    const rows=Object.entries(ports).filter(([k])=>s.services?.[k]?.active&&(!flags.includes('u')||flags.includes('t')));
    return header+rows.map(([k,port])=>'LISTEN  0      128    0.0.0.0:'+String(port).padEnd(12)+'0.0.0.0:*'+(processes&&user==='root'?' users:(("'+({ssh:'sshd',smbd:'smbd',apache2:'apache2'})[k]+'"))':'')+'\n').join('');
  };
  C.curl=({s,args})=>{
    if(args.length!==1||!/^http:\/\/(localhost|127\.0\.0\.1)(:80)?\/?$/.test(args[0]))fail('Simulacija podržava samo curl http://localhost');
    if(!s.services?.apache2?.active) return {out:'curl: (7) Failed to connect to localhost port 80\n',code:7};
    return 'Školski HTTP poslužitelj · Ubuntu\n';
  };
  C.ufw=({s,user,args})=>{
    root(user);
    const u=s.ufw, a=args.slice();
    const op=a.shift();
    const usage='ufw status [verbose|numbered] | enable | disable | default deny incoming | [delete] allow|deny PORT/tcp';
    if(op==='status'&&(!a.length||(a.length===1&&['numbered','verbose'].includes(a[0])))){
      if(!u.active)return 'Status: inactive\n';
      let out='Status: active\n';
      if(a[0]==='verbose')out+='Default: '+u.policy+' (incoming), allow (outgoing)\n';
      if(u.rules.length)out+='To              Action     From\n';
      return out+u.rules.map(({port,action},i)=>(a[0]==='numbered'?'[ '+(i+1)+'] ':'')+(port+'/tcp').padEnd(16)+action.toUpperCase().padEnd(11)+'Anywhere\n').join('');
    }
    let result='';
    if((op==='enable'||op==='disable')&&!a.length){
      u.active=op==='enable';result=u.active?'Firewall is active':'Firewall stopped';
    }else if(op==='default'&&['allow','deny'].includes(a[0])&&a[1]==='incoming'&&a.length===2){
      u.policy=a[0];result='Default incoming policy changed to '+u.policy;
    }else{
      const remove=op==='delete', action=remove?a.shift():op;
      const service=a.shift(), port=known(ports,service)?ports[service]:Number(service?.match(/^(\d{1,5})\/tcp$/)?.[1]);
      if(a.length||!['allow','deny'].includes(action)||!port||port>65535) fail(usage);
      const idx=u.rules.findIndex(r=>r.port===port&&r.action===action);
      if(remove){
        if(idx<0)fail('ufw: nema takvog pravila.');
        u.rules.splice(idx,1);result='Rule deleted';
      }else if(idx>=0)return 'Skipping adding existing rule\n';
      else{
        if(u.rules.length>=30)fail('Simulacija podržava do 30 pravila.');
        u.rules.push({port,action});result='Rule added';
      }
    }
    A.logEvent(s,'ufw',args.join(' '));
    return result+'\n';
  };
})();
