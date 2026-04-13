// Load Gulp
const { src, dest, task, watch, series, parallel } = require('gulp');

// CSS related plugins
const sass = require('gulp-sass')(require('sass'));
const autoprefixer = require('gulp-autoprefixer');

// JS related plugins
const uglify = require('gulp-uglify');
const babelify = require('babelify');
const browserify = require('browserify');
const source = require('vinyl-source-stream');
const buffer = require('vinyl-buffer');
const stripDebug = require('gulp-strip-debug');

// Utility plugins
const rename = require('gulp-rename');
const sourcemaps = require('gulp-sourcemaps');
const notify = require('gulp-notify');
const plumber = require('gulp-plumber');
const options = require('gulp-options');
const gulpif = require('gulp-if');
const del = require('del');
const fileinclude = require('gulp-file-include');
const inject = require('gulp-inject');

// Browser related plugins
const browserSync = require('browser-sync').create();

// Project related variables
const styleSRC = './Assets/scss/style.scss';
const styleURL = './docs/css/';
const mapURL = './';

const jsSRC = './Assets/js/';
const jsFront = 'main.js';
const jsFiles = [jsFront];
const jsURL = './docs/js/';

const imgSRC = './Assets/images/**/*';
const imgURL = './docs/images/';

const videoSRC = './Assets/videos/**/*';
const videoURL = './docs/videos/';

const fontsSRC = './Assets/fonts/**/*';
const fontsURL = './docs/fonts/';

const htmlSRC = './*.html';
const htmlURL = './docs/';

const styleWatch = './Assets/scss/**/*.scss';
const jsWatch = './Assets/js/**/*.js';
const imgWatch = './Assets/images/**/*.*';
const videoWatch = './Assets/videos/**/*.*';
const fontsWatch = './Assets/fonts/**/*.*';
const htmlWatch = './*.html';
const template = './Prototype/Templates/**/*.html';
const htmlComponent = './Prototype/Components/**/*.html';

// Browser Sync
function browser_sync() {
  browserSync.init({
    server: {
      baseDir: './docs/'
    }
  });
}

function reload(done) {
  browserSync.reload();
  done();
}

// CSS Task
function css(done) {
  src(styleSRC)
    .pipe(sourcemaps.init())
    .pipe(
      sass({
        outputStyle: 'compressed'
      }).on('error', sass.logError)
    )
    .pipe(
      autoprefixer({
        overrideBrowserslist: ['last 2 versions', '> 5%', 'Firefox ESR']
      })
    )
    .pipe(rename({ suffix: '.min' }))
    .pipe(sourcemaps.write(mapURL))
    .pipe(dest(styleURL))
    .pipe(browserSync.stream());

  done();
}

// JS Task
function js(done) {
  jsFiles.map(function (entry) {
    return browserify({
      entries: [jsSRC + entry]
    })
      .transform(babelify, { presets: ['@babel/preset-env'] })
      .bundle()
      .pipe(source(entry))
      .pipe(rename({ extname: '.min.js' }))
      .pipe(buffer())
      .pipe(gulpif(options.has('production'), stripDebug()))
      .pipe(sourcemaps.init({ loadMaps: true }))
      .pipe(uglify())
      .pipe(sourcemaps.write('.'))
      .pipe(dest(jsURL))
      .pipe(browserSync.stream());
  });

  done();
}

/* INJECT (Includes, JS, CSS) */
function include(done) {
  src('./Prototype/Templates/**/*.html')
    .pipe(
      fileinclude({
        prefix: '@@',
        indent: true,
        basepath: './Prototype/Components/**'
      })
    )
    .pipe(dest('./docs/Prototype/Templates'))
    .pipe(
      inject(
        src(['./docs/css/style.min.css', './docs/js/main.min.js'], {
          read: false
        }),
        { relative: true }
      )
    )
    .pipe(dest('./docs/Prototype/Templates'))
    .pipe(browserSync.stream());

  done();
}

// Helper
function triggerPlumber(src_file, dest_file) {
  return src(src_file).pipe(plumber()).pipe(dest(dest_file));
}

// Assets
function images() {
  return triggerPlumber(imgSRC, imgURL);
}

function videos() {
  return triggerPlumber(videoSRC, videoURL);
}

function fonts() {
  return triggerPlumber(fontsSRC, fontsURL);
}

function html() {
  return triggerPlumber(htmlSRC, htmlURL);
}

// Clean
function clean() {
  return del(['./docs']);
}

// Watch
function watch_files() {
  watch(styleWatch, series(css, reload));
  watch(jsWatch, series(js, reload));
  watch(imgWatch, series(images, reload));
  watch(videoWatch, series(videos, reload));
  watch(fontsWatch, series(fonts, reload));
  watch(htmlWatch, series(html, reload));
  watch(template, series(include, reload));
  watch(htmlComponent, series(include, reload));

  src(jsURL + 'main.min.js').pipe(
    notify({ message: 'Gulp is Watching' })
  );
}

// Tasks
task('css', css);
task('js', js);
task('images', images);
task('fonts', fonts);
task('html', html);
task('default', parallel(css, js, images, videos, fonts, html, include));
task('watch', parallel(browser_sync, watch_files));
