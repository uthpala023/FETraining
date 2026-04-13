// Load Gulp
const { src, dest, task, watch, series, parallel } = require('gulp');

// ✅ FIXED: Sass (modern)
const sass = require('gulp-sass')(require('sass'));
const autoprefixer = require('gulp-autoprefixer');

// JS related plugins
var uglify = require('gulp-uglify');
var babelify = require('babelify');
var browserify = require('browserify');
var source = require('vinyl-source-stream');
var buffer = require('vinyl-buffer');
var stripDebug = require('gulp-strip-debug');

// Utility plugins
var rename = require('gulp-rename');
var sourcemaps = require('gulp-sourcemaps');
var notify = require('gulp-notify');
var plumber = require('gulp-plumber');
var options = require('gulp-options');
var gulpif = require('gulp-if');
var del = require('del');
var fileinclude = require('gulp-file-include');
var inject = require('gulp-inject');

// Browser sync
var browserSync = require('browser-sync').create();

// Paths
var styleSRC = './Assets/scss/style.scss';
var styleURL = './docs/css/';
var mapURL = './';

var jsSRC = './Assets/js/';
var jsFront = 'main.js';
var jsFiles = [jsFront];
var jsURL = './docs/js/';

var imgSRC = './Assets/images/**/*';
var imgURL = './docs/images/';

var videoSRC = './Assets/videos/**/*';
var videoURL = './docs/videos/';

var fontsSRC = './Assets/fonts/**/*';
var fontsURL = './docs/fonts/';

var htmlSRC = './*.html';
var htmlURL = './docs/';

var styleWatch = './Assets/scss/**/*.scss';
var jsWatch = './Assets/js/**/*.js';
var imgWatch = './Assets/images/**/*.*';
var videoWatch = './Assets/videos/**/*.*';
var fontsWatch = './Assets/fonts/**/*.*';
var htmlWatch = './*.html';
var template = './Prototype/Templates/**/*.html';
var htmlComponent = './Prototype/Components/**/*.html';

// Browser sync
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

// ✅ FIXED CSS TASK
function css(done) {
    src([styleSRC])
        .pipe(plumber())
        .pipe(sourcemaps.init())
        .pipe(sass({
            outputStyle: 'compressed'
        }).on('error', sass.logError))
        
        // ✅ FIXED autoprefixer (no "browsers" option)
        .pipe(autoprefixer())
        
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

// Include
function include(done) {
    src('./Prototype/Templates/**/*.html')
        .pipe(fileinclude({
            prefix: '@@',
            indent: true,
            basepath: './Prototype/Components/'
        }))
        .pipe(dest('./docs/Prototype/Templates'))
        .pipe(inject(
            src(['./docs/css/style.min.css', './docs/js/main.min.js'], { read: false }),
            { relative: true }
        ))
        .pipe(dest('./docs/Prototype/Templates'))
        .pipe(browserSync.stream());
    done();
}

// Utilities
function triggerPlumber(src_file, dest_file) {
    return src(src_file)
        .pipe(plumber())
        .pipe(dest(dest_file));
}

function images() { return triggerPlumber(imgSRC, imgURL); }
function videos() { return triggerPlumber(videoSRC, videoURL); }
function fonts() { return triggerPlumber(fontsSRC, fontsURL); }
function html() { return triggerPlumber(htmlSRC, htmlURL); }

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

    src(jsURL + 'main.min.js')
        .pipe(notify({ message: 'Gulp is Watching' }));
}

// Tasks
task("css", css);
task("js", js);
task("images", images);
task("fonts", fonts);
task("html", html);
task("default", parallel(css, js, images, videos, fonts, html, include));
task("watch", parallel(browser_sync, watch_files));