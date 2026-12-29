#!/usr/bin/env python3
"""
gen_names_fish77.py

Uses the user's FISH_AUDIO_API_KEY to generate a massive ~1,000+ spoken name bank
(British / English, American, unisex & UK street nicknames) plus 32 matching carrier
phrases in one cohesive British voice (UK daniel), silence-trims, loudness-levels
every clip to -17.5 dB RMS (peak <= -1.5 dB), and packs everything into ONE ultra-compact
mono Opus audio sprite:
  - extracted/assets/www/audio/names77.opus  (~1.6-2.0 MB total!)
  - extracted/assets/www/audio/names77.json  (compact index + categories for instant UI search)
"""
import concurrent.futures
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

WORK = Path("/home/antigravity/work/dev72_work")
CACHE_DIR = WORK / "fish_names79_s3pro"
OUT_OPUS = WORK / "extracted/assets/www/audio/names77.opus"
OUT_JSON = WORK / "extracted/assets/www/audio/names77.json"

# Real human South-East English cast voice from Run the County's own fish_vo.py (DEZ) on Fish Audio s3-pro!
VOICE_ID = "2dce723ccdb24788a6b982cac31f0ff1"
MODEL = "s3-pro"

# 32 expressive carrier phrases in the exact same real DEZ voice on s3-pro for natural WebAudio splicing
CARRIERS = [
    ("welcome1", "[warm, cheerful young British mate] Welcome back,"),
    ("welcome2", "[upbeat, friendly British mate] Right then,"),
    ("welcome3", "[happy, natural British mate] Good to see you,"),
    ("welcome4", "[hyped, cheeky British mate] Let's run the county,"),
    ("phone1",   "[cheeky, calling out to a mate] Oi,"),
    ("phone2",   "[friendly, casual British mate] Alright,"),
    ("phone3",   "[lively, upbeat British mate] Yo,"),
    ("phone4",   "[focused, urgent British mate] Listen up,"),
    ("phone5",   "[casual, friendly British mate] Hey,"),
    ("suf_ok",   "[friendly, casual British mate] you alright mate?"),
    ("suf_at",   "[casual, calling a mate] where you at?"),
    ("suf_pick", "[urgent, playful British mate] pick up!"),
    ("dj1",      "[energetic British radio presenter, upbeat] Big shout out to"),
    ("dj2",      "[upbeat British radio DJ] This next tune goes out to"),
    ("dj3",      "[hyped British radio DJ] Big up"),
    ("dj_suf1",  "[energetic British radio presenter] rolling through the county right now!"),
    ("dj_suf2",  "[upbeat British radio DJ] keeping Berkshire moving!"),
    ("cop1",     "[urgent, procedural British police dispatch] Suspect identified:"),
    ("cop2",     "[urgent British police radio] All units, eyes on"),
    ("cop3",     "[clear British police dispatch] Visual on suspect:"),
    ("cop_suf1", "[urgent British police radio] is on the move!"),
    ("cop_suf2", "[urgent British police dispatch] heading fast through the district!"),
    ("race1",    "[excited British motorsport commentator] First place goes to"),
    ("race2",    "[amazed, cheering British voice] What a drive from"),
    ("race3",    "[celebratory, impressed British voice] Take a bow,"),
    ("race4",    "[thrilled British commentator] Unbelievable finish,"),
    ("zomb1",    "[tense, urgent, breathless British voice] Stay alive,"),
    ("zomb2",    "[alarmed, warning shout, British voice] Watch your back,"),
    ("zomb3",    "[hyped, intense British voice] Massive streak,"),
    ("zomb4",    "[determined, urgent British shout] Hold the line,"),
    ("win1",     "[impressed, approving British mate] Clean work,"),
    ("win2",     "[genuine respect, British mate] Respect,"),
]

# Curated ~1,000+ English / British / American male, female, unisex & UK street nicknames
# Format: (name, gender: m/f/u/n, region: uk/us/both)
RAW_UK_MALE = """
Adam Aaron Aiden Alan Albert Alec Alex Alexander Alfie Alfred Ali Alistair Allan Alvin
Andrew Andy Angus Anthony Anton Archie Arnold Arthur Ashley Ashton Austin Bailey Barnaby
Barry Basil Ben Benjamin Benji Bernard Bert Bertie Billy Blake Bobby Brad Bradley Brandon
Brendan Brett Brian Bruce Bryan Byron Caleb Callum Calvin Cameron Carl Carlos Caspar
Cecil Cedric Charles Charlie Chester Chris Christian Christopher Ciaran Clark Clarke Clay
Clayton Cliff Clifford Clive Colin Colm Conor Connor Conrad Corey Craig Curtis Dale Damian
Damien Damon Dan Daniel Danny Darren Daryl Dave David Dean Declan Denis Dennis Derek
Desmond Devin Devon Dexter Diarmuid Dominic Don Donald Donovan Dougie Douglas Drew Duane
Duncan Dylan Eddie Edgar Edmund Edouard Edward Edwin Eli Elias Elijah Elliot Elliott Ellis
Emil Emmanuel Eoin Eric Ernest Ethan Eugene Evan Ewan Ewen Fabian Felix Fergus Finlay
Finley Finn Fionn Fletcher Floyd Francis Frank Frankie Fraser Fred Freddie Frederick Gabriel
Gareth Gary Gavin Gene Geoff Geoffrey George Gerald Gerard Gerry Gideon Gilbert Giles
Glen Glenn Gordon Graeme Graham Grant Greg Gregory Guy Hamish Hank Harley Harold Harrison
Harry Harvey Hayden Hector Henry Herbert Howard Hudson Hugh Hugo Ian Iain Ibrahim Idris
Iggy Imran Isaac Isaiah Ivan Ivor Jack Jackie Jackson Jacob Jaden Jake Jamal James Jamie
Jared Jarrod Jason Jasper Jay Jayden Jed Jeff Jeffrey Jeremy Jerome Jerry Jesse Jethro
Jim Jimmy Joe Joel Joey John Johnathan Johnny Jon Jonah Jonas Jonathan Jonny Jordan
Jorge Joseph Josh Joshua Josiah Jude Julian Julius Justin Kai Kaleb Kane Karl Kasper
Kayden Keane Keegan Keenan Keith Kellan Kelvin Ken Kendall Kenneth Kenny Kent Kevin
Kian Kieran Killian Kingsley Kirk Kit Kobe Koby Kris Kristian Kristopher Kurt Kyle Lachlan
Lance Landon Larry Laurence Lawrence Lee Leighton Len Lennie Lenny Leo Leon Leonard
Leroy Les Leslie Lester Levi Lewis Liam Lincoln Lionel Lloyd Logan Lorcan Lorenzo Lou
Louie Louis Lucas Luca Luigi Luis Luke Luther Lyle Lyndon Mac Mack Mackenzie Maddox
Magnus Malcolm Malik Manny Marc Marcel Marco Marcus Mario Mark Marlon Marshall Martin
Marty Martyn Marvin Mason Mat Mathew Matt Matthew Maurice Max Maxim Maximilian Maxwell
Mel Melvin Micah Michael Micheal Mick Mickey Miguel Mike Mikey Miles Milo Milton Mitch
Mitchell Mo Mohamed Mohammad Mohammed Monty Morgan Morris Moses Muhammad Murray Myles
Nabil Nadir Nasir Nate Nathan Nathaniel Neil Nelson Neville Niall Nicholas Nick Nicky
Nico Nigel Nikhil Niko Noah Noel Nolan Norman Oliver Ollie Omar Orson Oscar Otis Otto
Owen Paddy Parker Pat Patrick Paul Paxton Pedro Percy Pete Peter Phil Philip Phillip
Phoenix Pierce Piers Porter Preston Prince Quentin Quinton Rafael Ralph Rami Ramon
Randall Randy Raphael Ray Raymond Reece Reed Regan Reggie Reginald Reid Remi Remy Reuben
Rex Reynold Rhys Ric Ricardo Rich Richard Richie Rick Rickey Ricky Riley Rio Rob Robbie
Robert Roberto Robin Rocco Rod Roderick Rodney Roger Rohan Roland Roman Romeo Ron Ronald
Ronan Ronnie Rory Ross Rowan Roy Ruben Rudy Rupert Russ Russell Ryan Sam Sameer Sami
Samir Sammy Samuel Saul Scott Sean Seb Sebastian Seth Shane Shaun Shawn Shay Shayne
Sheldon Sid Sidney Silas Simon Sonny Spencer Spike Stan Stanley Stefan Stephen Steve
Steven Stevie Stewart Stuart Tariq Taylor Ted Teddy Terence Terrance Terry Theo Theodore
Thomas Tim Timmy Timothy Tobias Toby Todd Tom Tommy Tony Travis Trent Trevor Trey
Tristan Troy Tucker Ty Tyler Tyrone Tyson Umar Victor Vince Vincent Wade Walker Wallace
Walter Warren Wayne Wes Wesley Wilfred Will William Willie Wilson Winston Woody Wyatt
Xander Xavier Zac Zach Zachary Zack Zain Zak Zane
""".split()

RAW_US_MALE = """
Abram Ace Adler Anders Andre Angelo Apollo Archer Ares Arlo Armani Atticus Axel Barrett
Baylor Beau Beckett Bennett Benson Bentley Bently Bodhi Boone Bowen Braeden Braxton Brayden
Braylon Brecken Brennan Brent Brenton Brice Brock Broderick Brody Bronson Brooks Bryce
Bryson Buck Buddy Cade Caden Cael Caiden Camden Cannon Carson Carter Case Cash Cason
Cassius Cayden Chance Chandler Chase Chauncey Chet Claybourne Cleo Clint Clinton Coby
Cody Cohen Colson Colt Colton Colten Conall Conner Corbin Cordell Corey Cornelius Cortez
Coty Crew Cristian Crosby Cruz Cullen Daxton Dax Dayton Deandre Deangelo Deon Deonte
Derrick Deshawn Deven Dewayne Diego Dillon Dion Dirk Donny Dontae Donovan Dorian Drake
Dwayne Dwight Easton Eliam Elian Elisha Elmer Elvis Emmet Emmett Emory Enoch Enzo Erik
Ernesto Erwin Esteban Everett Ezekiel Ezra Fallon Forrest Foster Franco Franklin Gage
Garrett Garrison Garyn Gianni Giovani Giovanni Grady Greyson Griffin Gunnar Gunner Gus
Gustavo Hank Harlan Harlen Hassan Hayes Heath Hendrix Holden Houston Huck Hughie Hunter
Iker Irvin Irving Isaias Israel Issac Jace Jalen Jamar Jamari Jaron Jase Jax Jaxon Jaxson
Jaxton Jayce Jayceon Jaylen Jayson Jedidiah Jefferson Jensen Jermaine Jett Jimmie Joaquin
Jonas Jonathon Jordy Jose Josue Jovanni Jr Judah Junior Justice Kade Kaden Kaeden Kaiden
Kairo Kaison Kameron Kamryn Karson Karter Kase Kasen Kash Kason Kayce Kaysen Kayson
Keaton Keanu Kellen Kendrick Kennith Kenyon Khalil Khari Kody Kole Kolton Konnor Korbin
Kyler Kyrie Lamar Lamont Landen Landyn Lane Langston Larryn Lawson Layne Layton Leander
Legend Leland Lennon Lennox LeoNardo Leonel Lestat Lindon Link Lorenzo Louie Lucian
Luka Lukas Macklin Macon Maddox Major Makai Malachi Malakai Malcolm Marcelo Marcos Marlowe
Marquis Mateo Matteo Maverick Maxton Memphis Messiah Micky Milan Miller Milo Nash
Nolan Oakley Odin Orion Orlando Osvaldo Pablo Palmer Parker Paulo Paxton Payton Peyton
Philip Pierce Porter Presley Princeton Quenton Quincy Quentin Quinton Raiden Ralphie
Ramiro Ramon Randall Randy Raul Raylan Raymond Rayden Reese Remington Remy Rhett Ricardo
Rico Ridge Rigoberto Riley River Rocco Rocky Rodolfo Rodrigo Rogelio Roland Rolando
Roman Rome Romeo Ronald Ronan Ronnie Rory Roscoe Ross Rowan Roy Royce Ruben Rudy Rufus
Russell Ryan Ryder Ryker Rylan Ryland Rylee Ryley Sage Salvador Sam Samson Santana
Santiago Santos Saul Sawyer Scottie Seamus Sean Sebastian Sergio Seth Shane Shannon
Shaun Shawn Shayne Shelby Sheldon Shelton Sherman Shiloh Silas Simeon Simon Skylar
Skyler Slade Solomon Sonny Soren Spencer Stetson Steve Steven Stone Sullivan Sutton Sylas
Tanner Tate Tatum Taylor Teagan Terrance Terrell Terry Thaddeus Thatcher Theo Theodore
Thiago Thomas Timber Timothy Titus Tobias Toby Todd Tom Tomas Tommy Tony Trace Travis
Trent Trenton Trevor Trey Tripp Tristan Triston Troy Truett Truman Tucker Turner Ty
Tye Tyler Tyree Tyrell Tyrese Tyrone Tyson Ulises Uriah Uriel Valentino Van Vance Vaughn
Vicente Victor Vince Vincent Vincenzo Wade Walker Wallace Walter Warren Waylon Wayne
Weldon Wendell Wes Wesley Weston Wilder Wiley Will William Willie Willis Wilson Winston
Wyatt Xander Xavier Xzavier Yosef Zachariah Zachary Zackary Zander Zane Zavier Zayd
Zayden Zayn Zayne Zeke Zion
""".split()

RAW_UK_FEMALE = """
Abbey Abbie Abigail Ada Adele Agnes Aimee Aisha Alana Alba Alexa Alexandra Alexis Alice
Alicia Alisha Alison Alma Alyssa Amanda Amber Amelia Amelie Amy Ana Anastasia Andrea
Angela Angelica Angelina Anita Anja Anna Annabel Annabelle Anne Annette Annie Anya April
Aria Arianna Astrid Audrey Ava Avery Beatrice Beau Becky Bella Belle Bernadette Bernie
Bess Bessie Beth Bethany Betsy Betty Beverley Bianca Billie Blair Bonnie Brenda Bridget
Brittany Brooke Bryony Caitlin Callie Camila Camilla Cara Carla Carly Carmen Carol Carole
Caroline Carolyn Carrie Casey Cassandra Cassidy Cat Catherine Cathy Catriona Cece Cecilia
Celeste Celia Cerys Chanel Chantelle Charlene Charlie Charlotte Charmaine Chelsea Cherie
Cheryl Cheyenne Chloe Christina Christine Ciara Cindy Claire Clara Clare Clarissa Claudia
Cleo Clodagh Colette Colleen Connie Constance Cora Courtney Crystal Daisy Dana Danielle
Daphne Darcie Darcy Daria Darlene Dawn Debbie Deborah Debra Delilah Demi Denise Diana
Diane Dianne Dina Dolly Dominique Donna Dora Doreen Doris Dorothy Dottie Eden Edith
Eileen Elaine Eleanor Elena Eliana Elinor Elisa Elise Eliza Elizabeth Ella Elle Ellen
Ellie Elodie Eloise Elsa Elsie Elspeth Emelia Emilia Emily Emma Emmeline Enid Erica
Erika Erin Esme Esmee Estelle Esther Ethel Eva Evangeline Eve Evelyn Evie Faith Farah
Faye Felicity Fern Fiona Fleur Flo Flora Florence Fran Frances Francesca Francine Frankie
Freya Frieda Gabby Gabriella Gabrielle Gail Gemma Genevieve Georgia Georgina Geraldine
Gill Gillian Gina Gladys Glenda Gloria Grace Gracie Greta Gwen Gwendoline Gwyneth Hailey
Haley Hallie Hannah Harmony Harriet Harriett Hattie Hayley Hazel Heather Heidi Helen
Helena Hermione Hilary Hilda Hollie Holly Honey Hope Ida Ila Imogen Ina India Indie
Indigo Ines Inez Ingrid Iona Irene Iris Irma Isabel Isabella Isabelle Isla Isobel Ivy
Jackie Jaclyn Jacqueline Jade Jamie Jan Jana Jane Janelle Janet Janice Janie Janine
Jasmine Jay Jayde Jayne Jean Jeanette Jeanine Jeanne Jemima Jemma Jenna Jennie Jennifer
Jenny Jess Jessa Jessica Jessie Jill Jillian Jo Joan Joanna Joanne Jocelyn Jodie Jody
Johanna Jolene Jordan Josephine Josie Joy Joyce Judith Judy Julia Juliana Julianne
Julie Juliet Juliette June Justine Kaitlin Kaitlyn Kara Karen Karin Karina Karla Karyn
Kassidy Kat Kate Katelyn Katherine Kathleen Kathryn Kathy Katie Katrina Katy Kay Kaya
Kayla Kayleigh Kayley Keira Kelly Kelsey Kendra Kennedy Kerri Kerry Kiara Kiera Kim
Kimberly Kirsty Kitty Klara Kylie Kyra Lacey Lacy Lana Lara Larissa Laura Lauren Laurie
Laverne Layla Lea Leah Leanne Leila Lena Leona Leonie Lesley Leslie Letitia Lexi Lexie
Lia Liana Libby Liberty Lidia Lila Lilah Lilian Liliana Lillian Lillie Lilly Lily Lina
Linda Lindsay Lindsey Lisa Livia Liz Liza Lizzie Lois Lola Lora Loren Lorena Loretta
Lori Lorna Lorraine Lottie Lou Louisa Louise Lucia Lucinda Lucy Luisa Lula Lulu Luna
Lydia Lynda Lyndsey Lynn Lynne Mabel Macey Macie Macy Maddy Madeline Madelyn Madison
Mae Maeve Magda Maggie Maisie Maisy Malaika Mallory Mandy Mara Marcella Marcia Margaret
Margarita Margo Margot Maria Mariah Marian Mariana Marianne Marie Mariella Marilyn Marina
Marion Marisa Marissa Marjorie Marlene Marlowe Martha Martina Mary Maryam Matilda Maud
Maude Maura Maureen Mavis Maxine May Maya Meaghan Meg Megan Meghan Mel Melanie Melinda
Melissa Melody Mercedes Meredith Mia Michaela Michelle Mila Mildred Milena Miley Millie
Milly Mimi Mina Mindy Minnie Mira Miranda Miriam Missy Misty Moira Mollie Molly Mona
Monica Monique Morgan Moya Mya Myra Nadia Nadine Nancy Naomi Natalia Natalie Natasha
Niamh Nichola Nicole Nicolette Niki Nikki Nina Nola Nora Norma Nuala Octavia Odette
Olga Olive Olivia Opal Orla Orlaith Paige Paisley Paloma Pamela Pandora Paris Pat Patience
Patricia Patsy Patti Patty Paula Paulette Pauline Pearl Peggy Penelope Penny Perrie
Petra Peyton Philippa Phillipa Phoebe Phyllis Pippa Polly Poppy Portia Precious Priya
Priscilla Prue Queenie Quinn Rachael Rachel Rae Raegan Ramona Raquel Rayna Reagan Rebecca
Rebekah Reese Regan Regina Renee Reyna Rhea Rhian Rhiannon Rhoda Rhonda Riley Rita
River Roan Roberta Robin Robyn Rochelle Romy Rona Ronda Rosa Rosalie Rosalind Rosalyn
Rosanna Rose Roselyn Rosemary Rosie Rosina Roslyn Rowena Roxana Roxanne Roxy Ruby Ruth
Sabina Sabine Sabrina Sadie Saffron Sage Sally Salma Sam Samantha Samira Sandra Sandy
Sanne Sara Sarah Sarina Sasha Saskia Savannah Scarlett Selina Selma Serena Shana Shanice
Shannon Sharon Shauna Shawn Shawna Shayla Sheila Shelby Shelley Shelly Sheree Sheri
Sheridan Sherri Sherrie Sherry Sheryl Shirley Shona Sian Sibyl Sidney Sienna Sierra
Simone Sinead Siobhan Skye Skyla Skylar Skyler Sloane Sofia Sonia Sonja Sonya Sophia
Sophie Soraya Stacey Stacy Stella Steph Stephanie Sue Sukie Summer Sunny Susan Susanna
Susannah Susanne Susie Suzanna Suzanne Suzie Suzy Sybil Sydney Sylvia Sylvie Tabitha
Talia Tallulah Tamara Tami Tamika Tamsin Tammy Tania Tanya Tara Taryn Tasha Tatiana
Tatum Taylor Teagan Tegan Teresa Teri Terri Terry Tess Tessa Thalia Thea Thelma Theresa
Tia Tiana Tiara Tiffany Tilly Tina Tisha Toni Tonia Tonya Tori Tracey Traci Tracie Tracy
Tricia Trina Trinity Trish Trisha Trudi Trudy Tula Uma Una Ursula Valerie Vanessa Vera
Verity Veronica Vicki Vickie Vicky Victoria Vienna Viola Violet Virginia Vivian Vivienne
Wanda Wendy Whitney Wilhelmina Willa Willow Wilma Winifred Winnie Winona Wren Yasmin
Yasmine Yvette Yvonne Zara Zaria Zelda Zoe Zoey Zola Zoya
""".split()

RAW_US_FEMALE = """
Addie Addison Adeline Adelyn Adelynn Alaina Alayna Alivia Aliyah Allie Allison Ally Allyson
Alyson Amara Amaya Amira Anaya Andrea Angelica Angelique Annalise Annika Ansley Aria
Ariana Arianna Ariel Arielle Ashlee Ashleigh Ashley Ashlyn Ashlynn Aspen Aubree Aubrey
Audrina Autumn Avalyn Ayla Bailey Baylee Bellamy Blakely Braelyn Brandi Brandy Breanna
Bree Brenna Briana Brianna Brielle Brinley Bristol Britney Brittany Brittney Brooklyn
Brooklynn Brynn Cadence Calliope Cambria Camryn Carissa Carlee Carley Carlie Carolyn
Carsyn Catalina Caylee Cecelia Celeste Charlee Charli Charleigh Charley Chastity Chelsey
Cheyanne Cheyenne Christina Christine Cierra Clara Clarissa Clementine Clover Collins
Cora Coral Corinne Cortney Courtney Cristal Cristina Cynthia Dafne Dahlia Dakota Dalila
Danica Daniela Daniella Daphne Daria Darla Davina Dayana Deanna Deja Delaney Delilah
Della Demetria Desirae Desiree Destinee Destiny Deven Devin Devon Diamond Diana Diane
Dominique Doreen Dulce Dylan Ebony Edie Elaine Elena Eliana Elianna Elisa Elise Eliza
Ella Elliana Ellianna Ellie Elodie Eloise Elyse Ember Emely Emersyn Emerson Emilee Emilia
Emily Emma Emmalyn Emmeline Emory Erika Erin Esmeralda Esperanza Estella Estelle Esther
Estrella Eva Evangeline Eve Evelyn Everleigh Everly Evie Faith Fallon Fatima Felicia
Fernanda Finley Fiona Frances Francesca Frankie Freya Frida Gabriela Gabriella Gabrielle
Gail Genesis Genevieve Georgia Gianna Gia Giana Giovanna Giselle Giada Gloria Grace
Gracelyn Gracelynn Gracie Greta Guadalupe Gwen Gwendolyn Hadley Hailee Hailey Haleigh
Haley Halle Hallie Hana Hanna Hannah Harley Harlow Harmony Harper Hattie Haven Hayden
Haylee Hayleigh Hayley Hazel Heather Heaven Heidi Helen Helena Henley Hilary Hillary
Holly Hope Hunter Iliana Imani India Indie Indigo Ines Ingrid Irene Iris Isabel Isabela
Isabella Isabelle Isadora Isla Ivana Ivory Ivy Izabella Jacey Jacie Jacklyn Jaclyn
Jacqueline Jada Jade Jaden Jadyn Jaelyn Jaelynn Jaime Jaimeson Jaliyah Jamila Jana Janae
Jane Janelle Janessa Janet Janice Janie Janine Janiya Jaqueline Jasmin Jasmine Jaycee
Jayda Jayde Jayden Jayla Jaylah Jaylee Jayleen Jaylen Jaylene Jaylin Jaylyn Jaylynn
Jazmin Jazmine Jazmyn Jean Jeanette Jeanne Jelena Jenna Jennifer Jenny Jensen Jeri
Jessa Jessica Jessie Jewel Jill Jillian Jimena Jo Joan Joana Joann Joanna Joanne Jocelyn
Jocelynn Jodie Jody Joelle Johanna Jolene Jolie Joni Jordan Jordyn Joselyn Josephine
Josie Journee Journey Joy Joyce Juanita Judith Judy Julia Juliana Julianna Julianne
Julie Juliet Juliette June Juniper Justice Justine Kaelyn Kai Kaia Kailee Kailey Kailyn
Kaitlin Kaitlyn Kaitlynn Kala Kali Kaliyah Kallie Kamila Kamryn Kara Karen Kari Karina
Karla Karlee Karley Karli Karlie Karly Karma Karyn Kasandra Kasey Kassandra Kassidy
Katalina Katarina Kate Katelyn Katelynn Katerina Katharine Katherine Kathleen Kathryn
Kathy Katie Katlyn Katrina Katy Kay Kaya Kaycee Kayden Kaydence Kaylee Kayleigh Kaylen
Kayley Kaylie Kaylin Kaylyn Kaylynn Keegan Keeley Keely Keilani Keira Kelis Kelley Kelli
Kellie Kelly Kelsey Kelsie Kendra Kenia Kenley Kenna Kennedi Kennedy Kensley Kenya Kenzie
Keri Kerri Kerry Keyla Khloe Kiana Kiara Kiera Kieran Kierra Kiersten Kiley Kim Kimber
Kimberlee Kimberley Kimberly Kimora Kinley Kinsley Kira Kirsten Kirstin Kourtney Krista
Kristen Kristi Kristie Kristin Kristina Kristine Kristy Krystal Kya Kyla Kylee Kyleigh
Kyler Kylie Kyra Lacey Laci Lacie Lacy Ladonna Laila Lainey Lakeisha Lakesha Lakisha
Lana Laney Lara Larissa Latasha Latisha Latonya Latoya Laura Laurel Lauren Lauri Laurie
Lauryn Layla Lea Leah Leann Leanna Leanne Leia Leila Leilani Lena Lennon Lennox Leona
Leslie Lesly Leticia Lexi Lexie Lexis Lia Liana Libby Liberty Lidia Lila Lilah Lilia
Lilian Liliana Lilianna Lilianne Lillian Lilliana Lillie Lilly Lily Lilyana Lina Linda
Lindsay Lindsey Linnea Lisa Lisbeth Lisette Lissette Livia Liz Lizbeth Lizeth Lizette
Lizzie Logan Lola London Londyn Lora Lorelai Lorelei Loren Lorena Loretta Lori Lorrie
Lottie Lou Louisa Louise Lucero Lucia Luciana Lucille Lucinda Lucy Luella Luisa Lupe
Lupita Luz Lydia Lyla Lynda Lynette Lynn Lynne Lyric Mabel Maci Macie Mackenzie Macy
Madalyn Madalynn Maddison Maddie Maddyn Madelyn Madelynn Madilyn Madilynn Madisen Madison
Madisyn Madyson Mae Maeve Magdalena Maggie Magnolia Maia Maile Maisie Makayla Makenna
Makenzie Malia Maliyah Mallory Mandy Mara Marcella Marci Marcia Marcy Margaret Margarita
Margaux Margo Margot Maria Mariah Mariam Marian Mariana Marianna Marianne Maribel
Maricela Marie Mariela Marilyn Marin Marina Marion Marisa Marisol Marissa Maritza
Marjorie Marla Marlee Marlena Marlene Marleny Marley Marlowe Marnie Marsha Marta Martha
Martina Mary Maryam Maryann Maryanne Maryjane Marylou Masey Matilda Mattie Maura
Maureen Mavis Maxine May Maya Mayra Mckenna Mckenzie Mckinley Meagan Meaghan Megan
Meghan Mei Melani Melanie Melany Melina Melinda Melisa Melissa Melody Mercedes Meredith
Meri Merissa Merry Mia Miah Micaela Micayla Michaela Michela Michele Michelle Mikaela
Mikayla Mila Milagros Milana Milani Mildred Milena Miley Millie Milly Mimi Mina Mindy
Minerva Minnie Mira Miracle Miranda Miriam Missy Misty Mitzi Miya Moira Mollie Molly
Mona Monica Monika Monique Montana Morgan Moriah Mya Myah Myla Myra Myranda Nadia Nadine
Nahomi Nala Nancy Naomi Natalia Natalie Nataly Natalya Natasha Nathalia Nathalie Naya
Nayeli Nellie Nelly Nia Nichole Nicki Nicole Nicolette Niki Nikki Nikola Nina Nola
Nora Norah Norma Nova Nyla Nylah Oakley Octavia Odalis Odalys Odette Olga Olive Olivia
Opal Ophelia Ora Oriana Orla Paige Paisley Paloma Pamela Paola Paris Parker Patience
Patrice Patricia Patsy Patti Patty Paula Paulette Paulina Pauline Payton Pearl Peggy
Penelope Penny Perla Peyton Phaedra Phoebe Phoenix Phyllis Piper Pippa Poppy Portia
Precious Presley Princess Priscilla Priya Promise Prudence Queen Quinn Rachael Rachel
Rachelle Rae Raegan Raelyn Raelynn Raina Raine Ramona Randa Randi Randy Raquel Raven
Rayna Rayne Reagan Reanna Rebeca Rebecca Rebekah Reese Regan Regina Reilly Reina Remi
Remington Remy Rena Renae Renata Renee Reyna Rhea Rhiannon Rhoda Rhonda Ria Rianna
Richelle Rikki Riley Rina Rita River Rivka Roberta Robin Robyn Rochelle Rocio Romina
Romy Rona Ronda Rosa Rosalee Rosalia Rosalie Rosalind Rosalinda Rosalyn Rosanna Rosario
Rose Roseanne Roselyn Rosemary Rosie Roslyn Rossana Rowena Roxana Roxanne Roxy Royal
Royalty Ruby Rylee Ryleigh Rylie Saba Sabina Sabrina Sade Sadie Saffron Sage Saige
Salena Salina Sally Salma Salome Sam Samantha Samara Samira Sammie Sammy Sandra Sandy
Saniya Saniyah Sara Sarah Sarahi Sarai Sarina Sasha Saskia Saundra Savana Savanah
Savanna Savannah Sawyer Scarlett Scout Selah Selena Selina Selma Senaida Serena Serenity
Shae Shaina Shakira Shana Shanda Shane Shaneka Shanelle Shanice Shaniya Shanna Shannan
Shannon Shanon Shanta Shante Shantel Shantell Shara Shari Sharilyn Sharon Sharyn Shauna
Shaunta Shawna Shawnda Shawnte Shay Shaye Shayla Shaylee Shayna Shea Sheena Sheila
Shelbi Shelbie Shelby Shelia Shelley Shelly Sheree Sheri Sherri Sherrie Sherry Sheryl
Shianne Shiela Shiloh Shira Shirley Shonda Shyla Shyann Shyanne Sia Siana Sidnee Sidney
Sienna Sierra Sigrid Silvia Simone Sina Sinead Siobhan Skye Skyla Skylar Skyler Sloane
Sofia Sofie Solange Sonia Sonja Sonya Sophia Sophie Soraya Stacey Staci Stacie Stacy
Star Starla Stefani Stefanie Stella Stephani Stephanie Stephany Stevie Stormi Stormy
Sue Suellen Summer Sunita Sunny Sunshine Susan Susana Susanna Susannah Susanne Susi
Susie Suzan Suzanna Suzanne Suzette Suzie Suzy Sybil Sydnee Sydney Sydni Sydnie Sylvia
Sylvie Tabatha Tabitha Talia Taliyah Tallulah Tamara Tameka Tamera Tami Tamia Tamika
Tamiko Tammi Tammie Tammy Tamsin Tania Tanika Tanisha Tanya Tara Tarah Taryn Tasha
Tashina Tatiana Tatum Tatyana Tawana Tawnya Taylor Tayler Teagan Tegan Tenisha Teresa
Teri Terra Terri Terrie Terry Tess Tessa Thalia Thea Thelma Theresa Therese Tia Tiana
Tianna Tiara Tiarra Tierra Tiffany Tiffani Tiffanie Tiffiny Tilly Tina Tinisha Tisha
Toby Tomika Tomiko Toni Tonia Tonja Tonya Tori Torie Torri Torrie Tory Tasha Tracey
Traci Tracie Tracy Tresa Tressa Tricia Trina Trinity Trish Trisha Trista Tristan Trudi
Trudy Trula Tula Tyra Uma Una Unique Ursula Valencia Valentina Valeria Valerie Valery
Vanesa Vanessa Veda Velma Venessa Vera Verity Verna Veronica Vicki Vickie Vicky Victoria
Vida Vienna Vina Viola Violet Violeta Viridiana Virginia Vivian Viviana Vivienne Wanda
Wendi Wendy Whitley Whitney Wilhelmina Willa Willow Wilma Winifred Winnie Winona Winter
Wren Wynter Ximena Xiomara Yadira Yahaira Yajaira Yamila Yamilet Yamileth Yaneli Yareli
Yaretzi Yaritza Yasmin Yasmine Yazmin Yesenia Yessenia Yolanda Yoselin Yuliana Yulissa
Yvette Yvonne Zada Zadia Zaira Zana Zandra Zaniyah Zara Zaria Zariah Zariyah Zaylee
Zelda Zella Zena Zenaida Zia Zina Zita Zoe Zoey Zoie Zola Zora Zoya Zuri
""".split()

RAW_NICKNAMES = """
Cal Calvin Boss Bruv Chief Guv King Queen Legend Mate Ace Cap Ghost Shadow Wolf Hawk Viper
Blaze Storm Tank Doc Mac Red Blue Gaffer Skipper Champ Rookie Sniper Reaper Racer Drifter
Outlaw Bandit Maverick Turbo Nitro Diesel Sparks Jinx Echo Nova Raven Bex Daz Gaz Baz
Taz Kaz Maz Shaz Ste Deano Robbo Thommo Smudge Chalky Geordie Scouse Brummie Manc Govna
BigMan Guvnor Lad Bruva
""".split()


def build_name_list():
    """Return deduplicated, curated ~1,000+ name entries: (name, gender, region)."""
    seen = {}
    # Priority order: guaranteed favorites first, then UK, US, nicknames
    priority = [
        ("Cal", "n", "uk"), ("Calvin", "m", "both"),
        ("Adam", "m", "both"), ("James", "m", "both"), ("John", "m", "both"), ("Freddie", "m", "uk"),
    ]
    for nm, g, r in priority:
        seen[nm.lower()] = (nm, g, r)

    for nm in RAW_NICKNAMES:
        k = nm.lower()
        if k not in seen:
            seen[k] = (nm, "n", "uk")

    uk_m_set = {x.lower() for x in RAW_UK_MALE}
    us_m_set = {x.lower() for x in RAW_US_MALE}
    uk_f_set = {x.lower() for x in RAW_UK_FEMALE}
    us_f_set = {x.lower() for x in RAW_US_FEMALE}

    all_m = []
    for nm in RAW_UK_MALE + RAW_US_MALE:
        k = nm.lower()
        if k not in seen and re.fullmatch(r"[A-Za-z]{2,14}", nm):
            reg = "both" if (k in uk_m_set and k in us_m_set) else ("uk" if k in uk_m_set else "us")
            all_m.append((nm[0].upper() + nm[1:], "m", reg))
            seen[k] = all_m[-1]

    all_f = []
    for nm in RAW_UK_FEMALE + RAW_US_FEMALE:
        k = nm.lower()
        if k in seen:
            # Upgrade to unisex if present in both male and female lists
            old = seen[k]
            if old[1] == "m":
                seen[k] = (old[0], "u", "both")
            continue
        if re.fullmatch(r"[A-Za-z]{2,14}", nm):
            reg = "both" if (k in uk_f_set and k in us_f_set) else ("uk" if k in uk_f_set else "us")
            all_f.append((nm[0].upper() + nm[1:], "f", reg))
            seen[k] = all_f[-1]

    # Pick balanced curated ~1,220 names: ALL nicknames + ALL unisex + ALL UK/both male + top US male + balanced UK/US female
    nicks = [it for it in seen.values() if it[1] == "n"]
    unisex = [it for it in seen.values() if it[1] == "u"]
    males = [it for it in seen.values() if it[1] == "m"]
    females = [it for it in seen.values() if it[1] == "f"]

    reg_rank = lambda r: 0 if r == "both" else (1 if r == "uk" else 2)
    males.sort(key=lambda it: (reg_rank(it[2]), it[0].lower()))
    females.sort(key=lambda it: (reg_rank(it[2]), it[0].lower()))

    # Keep ALL UK+both males plus top US males (up to 560), and balanced UK+US females (up to 520)
    uk_both_m = [it for it in males if it[2] != "us"]
    us_only_m = [it for it in males if it[2] == "us"][:max(60, 560 - len(uk_both_m))]
    # Also ensure key US favorites & full A-Z female coverage
    sel_m = uk_both_m + us_only_m
    uk_both_f = [it for it in females if it[2] != "us"]
    us_only_f = [it for it in females if it[2] == "us"][:60]
    sel_f = uk_both_f + us_only_f

    selected = list({it[0].lower(): it for it in (nicks + unisex + sel_m + sel_f)}.values())
    selected.sort(key=lambda x: x[0].lower())
    return selected


def fish_tts_clip(key: str, text: str, out_mp3: Path, max_s: float = 2.6):
    if out_mp3.exists() and out_mp3.stat().st_size > 1200:
        return "cached"
    last_err = None
    for attempt in range(4):
        try:
            t_in = text if attempt < 2 else text.rstrip(".") + "!"
            payload = json.dumps({
                "text": t_in,
                "reference_id": VOICE_ID,
                "format": "mp3",
                "mp3_bitrate": 128,
                "normalize": True,
                "temperature": 0.75,
                "top_p": 0.8,
                "latency": "normal",
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://api.fish.audio/v1/tts",
                data=payload,
                method="POST",
                headers={
                    "Authorization": f"Bearer {key}",
                    "Content-Type": "application/json",
                    "model": MODEL,
                    "User-Agent": "RunTheCounty/1.9.12",
                },
            )
            with urllib.request.urlopen(req, timeout=35) as resp:
                data = resp.read()
            if len(data) < 1200:
                raise RuntimeError(f"tiny mp3 {len(data)}B")
            tmp = out_mp3.with_suffix(".tmp.mp3")
            tmp.write_bytes(data)
            dur = float(subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(tmp)]
            ).decode().strip())
            if dur > max_s and attempt < 3:
                tmp.unlink(missing_ok=True)
                time.sleep(0.25)
                continue
            tmp.replace(out_mp3)
            return "gen"
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            time.sleep(1.0 * (attempt + 1))
        except Exception as e:
            last_err = str(e)
            time.sleep(0.6 * (attempt + 1))
    raise RuntimeError(f"Failed TTS for {text!r}: {last_err}")


def process_clip(src_mp3: Path, dst_wav: Path, target_rms: float = -17.0, max_dur: float = 1.65):
    import array, math, wave
    SR = 48000
    af_trim = (
        "highpass=f=75,"
        "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,"
        "areverse,silenceremove=start_periods=1:start_silence=0.03:start_threshold=-42dB,areverse"
    )
    raw = subprocess.check_output(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src_mp3), "-ac", "1", "-ar", str(SR), "-af", af_trim, "-f", "s16le", "-"],
    )
    samples = array.array("h")
    samples.frombytes(raw)
    if len(samples) < 4000:
        raw = subprocess.check_output(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src_mp3), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
        )
        samples = array.array("h")
        samples.frombytes(raw)
    max_n = int(max_dur * SR)
    if len(samples) > max_n:
        samples = samples[:max_n]
    n = len(samples)
    if n == 0:
        samples = array.array("h", [0] * 4800)
        n = len(samples)
    sq = sum(x * x for x in samples) / n
    rms = math.sqrt(sq) / 32768.0 if sq > 0 else 0.05
    rms_db = 20.0 * math.log10(max(rms, 1e-5))
    gain_db = max(-10.0, min(12.0, target_rms - rms_db))
    gain = 10.0 ** (gain_db / 20.0)
    ceil = 0.84 * 32767.0
    fi = min(480, n // 4)   # 10ms fade in
    fo = min(720, n // 4)   # 15ms fade out
    out = array.array("h", [0] * n)
    for i, x in enumerate(samples):
        v = x * gain
        if i < fi:
            v *= i / fi
        elif i >= n - fo:
            v *= (n - 1 - i) / fo
        if v > ceil:
            v = ceil + (32767.0 - ceil) * math.tanh((v - ceil) / (32767.0 - ceil))
        elif v < -ceil:
            v = -ceil - (32767.0 - ceil) * math.tanh((-v - ceil) / (32767.0 - ceil))
        out[i] = max(-32767, min(32767, int(v)))
    with wave.open(str(dst_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out.tobytes())
    return n / float(SR)


def main():
    key = os.environ.get("FISH_AUDIO_API_KEY", "").strip()
    if not key:
        raise RuntimeError("FISH_AUDIO_API_KEY missing!")

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    names = build_name_list()
    print(f"Prepared {len(names)} unique UK/US/Nickname entries + {len(CARRIERS)} carrier phrases (model={MODEL}, voice=DEZ).", flush=True)

    jobs = []
    for cid, txt in CARRIERS:
        jobs.append(("c", cid, txt, CACHE_DIR / f"c_{cid}.mp3", 4.5))
    for nm, g, r in names:
        slug = nm.lower()
        base_nm = "Big Man" if nm == "BigMan" else nm
        spoken = f"[friendly, natural young British voice] {base_nm}."
        jobs.append(("n", nm, spoken, CACHE_DIR / f"n_{slug}.mp3", 2.4))

    def worker(job):
        kind, label, txt, mp3, mx = job
        st = fish_tts_clip(key, txt, mp3, max_s=mx)
        return kind, label, st

    for rnd in range(3):
        pending = [j for j in jobs if not (j[3].exists() and j[3].stat().st_size > 1200)]
        if not pending:
            break
        done = 0
        t0 = time.time()
        with concurrent.futures.ThreadPoolExecutor(max_workers=8 if rnd == 0 else 4) as ex:
            futs = [ex.submit(worker, j) for j in pending]
            for f in concurrent.futures.as_completed(futs):
                try:
                    f.result()
                    done += 1
                    if done % 100 == 0 or done == len(pending):
                        print(f"  TTS round {rnd+1}: {done}/{len(pending)} ({time.time()-t0:.1f}s)", flush=True)
                except Exception as e:
                    print(f"  [WARN] {e}", flush=True)
        time.sleep(1.2)

    print("Leveling & packing into studio 48kHz Opus sprite...", flush=True)
    with tempfile.TemporaryDirectory() as td:
        td_p = Path(td)
        pad_wav = td_p / "pad.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "0.04", str(pad_wav)],
            check=True,
        )
        pad_dur = 0.04

        proc_tasks = []
        for idx, (cid, txt) in enumerate(CARRIERS):
            mp3 = CACHE_DIR / f"c_{cid}.mp3"
            if mp3.exists():
                proc_tasks.append(("c", idx, cid, mp3, td_p / f"c_{idx:03d}.wav", 4.2))
        for idx, (nm, g, r) in enumerate(names):
            mp3 = CACHE_DIR / f"n_{nm.lower()}.mp3"
            if mp3.exists():
                proc_tasks.append(("n", idx, (nm, g, r), mp3, td_p / f"n_{idx:04d}.wav", 1.55))

        results = {}
        def proc_one(t):
            kind, idx, meta, mp3, wav, mx = t
            d = process_clip(mp3, wav, target_rms=-17.0, max_dur=mx)
            return kind, idx, meta, wav, d

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            for kind, idx, meta, wav, d in ex.map(proc_one, proc_tasks):
                results[(kind, idx)] = (meta, wav, d)

        concat_list = []
        carrier_map = {}
        name_rows = []
        cursor = 0.0

        for idx, (cid, _) in enumerate(CARRIERS):
            if ("c", idx) not in results:
                continue
            _, wav, d = results[("c", idx)]
            carrier_map[cid] = [round(cursor, 3), round(d, 3)]
            concat_list.append(wav)
            concat_list.append(pad_wav)
            cursor += d + pad_dur

        for idx, (nm, g, r) in enumerate(names):
            if ("n", idx) not in results:
                continue
            _, wav, d = results[("n", idx)]
            name_rows.append([nm, g, r, round(cursor, 3), round(d, 3)])
            concat_list.append(wav)
            concat_list.append(pad_wav)
            cursor += d + pad_dur

        list_file = td_p / "concat.txt"
        list_file.write_text("\n".join(f"file '{p}'" for p in concat_list) + "\n")
        OUT_OPUS.parent.mkdir(parents=True, exist_ok=True)
        # Fullband 48kHz mono 32 kbps studio Opus (-application audio): natural warm human voice, ~3.4 MB total!
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-f", "concat", "-safe", "0", "-i", str(list_file),
                "-c:a", "libopus", "-b:a", "32k", "-vbr", "on", "-application", "audio",
                str(OUT_OPUS),
            ],
            check=True,
        )

    OUT_JSON.write_text(json.dumps({"v": 1, "c": carrier_map, "n": name_rows}, separators=(",", ":")))
    vd = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(OUT_OPUS), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    print(
        f"\nBuilt {OUT_OPUS.name}: {OUT_OPUS.stat().st_size/1024/1024:.2f} MB ({OUT_OPUS.stat().st_size} bytes), "
        f"{OUT_JSON.name}: {OUT_JSON.stat().st_size/1024:.1f} KB, "
        f"carriers={len(carrier_map)}, names={len(name_rows)}, total_dur={cursor:.1f}s"
    )
    for line in vd.stderr.splitlines():
        if "mean_volume" in line or "max_volume" in line:
            print(" ", line.strip())


if __name__ == "__main__":
    main()
