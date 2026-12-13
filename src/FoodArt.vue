<script setup>
// Original vector plates. Color is an accent, never the only label.
defineProps({ art: { type: String, default: 'burger' }, hero: Boolean })
const paper = {
  burger: '#ffd984',
  pizza: '#ffc6aa',
  salad: '#b9dfca',
  tacos: '#ffca8b',
  soda: '#f7b9a4',
  cake: '#eac9c1',
  bowl: '#a8d9d6',
  fries: '#f9da91',
}
</script>
<template>
  <svg
    class="plate"
    viewBox="0 0 340 190"
    aria-hidden="true"
    preserveAspectRatio="xMidYMid meet"
    :style="{ backgroundColor: hero ? 'transparent' : paper[art] }"
  >
    <g v-if="!hero" fill="none" stroke="#172323" stroke-width="2" opacity=".22">
      <path
        d="M27 48h16M35 40v16M292 135h17m-8-8v16M282 37l9-8m1 17 12-3m-30-12 4-13M50 140l8-9m-19-1 10-7"
      />
    </g>
    <ellipse cx="171" cy="168" rx="91" ry="8" fill="#172323" opacity=".13" />
    <g stroke="#24231f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <g v-if="art === 'burger'" transform="rotate(-5 170 98)">
        <path d="M86 124h168q0 38-32 38H118q-32 0-32-38Z" fill="#e58a34" />
        <path d="M91 133h156q-3 13-24 13H112q-16 0-21-13" fill="#ffc369" stroke="none" />
        <rect x="78" y="108" width="184" height="26" rx="13" fill="#733625" />
        <path d="m99 121 10 2m15-1h12m62 2 10-3m19 1 13-3" fill="none" stroke="#3d221f" />
        <path d="M82 103l41 8 27-2 32 25 35-23 41-6-14-14H91Z" fill="#ffce31" />
        <path
          d="M90 92q-13 0-17 9 1 13 16 8t29-1q11 8 26-2t29 0q16 10 30-1t27 1q17 11 33-1-1-20-24-22Z"
          fill="#84b957"
        />
        <rect x="85" y="77" width="166" height="17" rx="8" fill="#dc4428" />
        <path d="M81 75Q88 22 167 22q79 0 93 53 1 7-9 7H92q-13-1-11-7Z" fill="#f7a748" />
        <path d="M93 67q16-40 73-40 49 0 77 36Z" fill="#ffc96c" stroke="none" />
        <path
          d="m119 54 6-4m27-10 6 1m26-4 4 5m26 9 6 3m-49 6 7-3"
          fill="none"
          stroke="#fff2cf"
          stroke-width="5"
        />
      </g>
      <g v-else-if="art === 'soda'" transform="rotate(8 170 100)">
        <path d="M179 74V22h49" stroke="#202522" stroke-width="11" fill="none" />
        <path d="M179 74V22h49" stroke="#fff7e7" stroke-width="4" fill="none" />
        <circle cx="116" cy="56" r="32" fill="#6e9b48" />
        <circle cx="116" cy="56" r="25" fill="#d4e17b" stroke="#fff9dc" />
        <path d="M116 34v44M94 56h44m-38-16 32 32m0-32-32 32" stroke="#fff9dc" stroke-width="3" />
        <path d="M118 51h111l-18 112h-76Z" fill="#ffefdc" />
        <path d="M125 72h97l-15 86h-68Z" stroke="none" fill="#d93748" />
        <path
          d="m142 78 25 2-4 22-22-2Zm35-5 22-8 6 20-22 7Z"
          stroke="#fff6de"
          fill="#ff9d8f"
          stroke-width="3"
        />
        <rect x="111" y="44" width="125" height="12" fill="#fff8e4" rx="6" />
        <path d="m145 111 5 30" stroke="#ffd7b6" stroke-width="6" />
        <circle
          v-for="k in 4"
          :key="k"
          :cx="168 + (k % 2) * 19"
          :cy="101 + 11 * k"
          r="3"
          fill="#fff5da"
          stroke="none"
        />
      </g>
      <g v-else-if="art === 'pizza'" transform="rotate(13 170 95)">
        <path d="M100 50q-6 62 65 122l79-132Z" fill="#eb8c34" />
        <path d="M91 43q25 99 74 126l80-131Q170-5 91 43Z" fill="#ffdc6a" />
        <path d="M84 47Q171-9 250 39q8 20-12 20-78-37-143 9Q78 66 84 47Z" fill="#e5994e" />
        <circle
          v-for="p in [
            [135, 75],
            [192, 65],
            [160, 116],
          ]"
          :key="p[0]"
          :cx="p[0]"
          :cy="p[1]"
          r="15"
          fill="#dd462e"
          stroke-width="3"
        />
        <path
          d="M163 98q-2-24 22-16-6 17-22 16Zm40-6q-23-3-23 16 16 4 23-16Z"
          fill="#729850"
          stroke-width="2"
        />
      </g>
      <g v-else-if="art === 'fries'" transform="rotate(-8 170 105)">
        <rect
          v-for="(a, k) in [-19, -11, -5, 3, 8, 14, 24]"
          :key="a"
          :x="111 + 16 * k"
          :y="25 + (k % 3) * 10"
          width="18"
          height="99"
          :transform="'rotate(' + a + ' ' + (120 + 16 * k) + ' 97)'"
          fill="#ffe37c"
          rx="3"
        />
        <path d="M88 75q80 48 164 0l-20 84H111Z" fill="#d4482f" />
        <path d="M130 114q41 13 80 0l-5 25q-33 9-70 0Z" fill="#ffe195" />
      </g>
      <g v-else-if="art === 'cake'">
        <path d="M82 97h177v62H82Z" fill="#743a2b" />
        <path d="M82 119h177v15H82Z" fill="#fff3d5" />
        <path d="m82 97 137-70q36 14 40 70Z" fill="#ad5a3f" />
        <path
          d="M82 97q25-10 34 4t24 0q20-12 38 3t33-3q23-14 48-4"
          fill="none"
          stroke="#fbe5ca"
          stroke-width="11"
        />
        <ellipse cx="194" cy="70" rx="29" ry="13" fill="#fff4d9" />
        <circle cx="194" cy="51" r="15" fill="#e94836" />
        <path d="M194 38q12-24 28-18" fill="none" />
      </g>
      <g v-else-if="art === 'tacos'">
        <g v-for="k in 2" :key="k" :transform="'translate(' + (k * 43 - 71) + ' ' + (k * 33 - 50) + ')'">
          <path d="M88 134q8-89 82-89t82 89Z" fill="#ffc24a" />
          <path
            d="M88 130q-9-32 19-30-9-24 19-25 3-20 28-12 29-20 41 9 24-9 30 17 29 7 16 36Z"
            fill="#72a945"
          />
          <circle
            v-for="i in 4"
            :key="i"
            :cx="92 + 31 * i"
            :cy="93 - (i % 3) * 7"
            r="9"
            fill="#e45337"
          />
          <path d="M84 136Q123 26 244 124l3 11Z" fill="#ffe27d" />
          <path d="M134 114h3m30 6h3m-14-19h3m43 16h3" stroke="#d99d44" />
        </g>
      </g>
      <g v-else>
        <path
          d="M91 90q-21-22 2-35t34 4q-3-31 22-33 20-3 27 26 24-34 45-17 21 14 4 34 38-20 33 24Z"
          fill="#68994a"
        />
        <path
          d="M103 94q-2-45 38-41 20-13 40 11 43-21 58 32Z"
          :fill="art === 'bowl' ? '#fff3d5' : '#add65f'"
        />
        <circle
          v-for="p in [
            [127, 77],
            [180, 51],
            [218, 77],
          ]"
          :key="p[0]"
          :cx="p[0]"
          :cy="p[1]"
          r="16"
          fill="#eb5132"
          stroke-width="3"
        />
        <path d="M95 93q-3-50 69-16l17 16Zm68-8q25-39 56 11Z" fill="#c4dc68" />
        <path d="M77 89q7 49 59 67h68q53-21 59-67Z" fill="#fff7e5" />
        <path d="M91 119h160m-152 10h144" stroke="#28847a" stroke-width="5" />
        <path d="M135 156v8h69v-8Z" fill="#fff7e5" />
      </g>
    </g>
  </svg>
</template>
